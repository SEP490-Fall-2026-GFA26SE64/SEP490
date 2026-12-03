#!/usr/bin/env python3
"""Build the RQ3 replay fixtures used by /platform-admin/rq3-benchmark.

The page replays saved runs; it never re-simulates. For each saved run this script reads
results/rq3/<runId>/events.jsonl.gz (written by com.adaptlearngraph.research.Rq3SimulationRunner),
packs every policy event into a compact form and writes

    frontend/public/fixtures/rq3-replay/<runId>.json.gz

Before writing, it replays the packed events and checks them against the run's own report.json:
for every profile and policy, the mean over replicates of D(u, b) at each checkpoint, and the mean
final D, must equal the report (which rounds to 4 decimals). Any mismatch aborts the build.

Usage: python3 documents/research/tools/build_rq3_replay_fixture.py [runId ...]
"""
from __future__ import annotations

import gzip
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
RESULTS = REPO / 'documents/research/results/rq3'
OUT = REPO / 'frontend/public/fixtures/rq3-replay'
CATALOG = REPO / 'frontend/public/fixtures/rq1-catalog'
DEFAULT_RUNS = ['20261125-r2-runtime-parity', '20261129-until-completion']
POLICIES = ['S0', 'A0', 'S1']
ACTIONS = {'LEARN': 'L', 'ASSESS': 'A', 'RETAKE': 'R', 'STOP': 'S'}
TOLERANCE = 5.1e-5  # report.json rounds to 4 decimals


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def distance_at(packed: list[list], baseline: float, budget: float) -> float:
    """D(u, b) after the last non-STOP event within budget b; works on packed events."""
    d = baseline
    for e in packed:
        if e[0] == 'S' or e[3] > budget:
            continue
        d = e[5]
    return d


def build(run_id: str) -> dict:
    run_dir = RESULTS / run_id
    report = json.loads((run_dir / 'report.json').read_text())
    manifest = json.loads((run_dir / 'run-manifest.json').read_text())
    events_file = run_dir / 'events.jsonl.gz'

    requirements: list[str] = []
    modules: list[str] = []
    req_idx: dict[str, int] = {}
    mod_idx: dict[str, int] = {}

    def ri(code: str | None) -> int:
        if code is None:
            return -1
        if code not in req_idx:
            req_idx[code] = len(requirements)
            requirements.append(code)
        return req_idx[code]

    def mi(code: str | None) -> int:
        if code is None:
            return -1
        if code not in mod_idx:
            mod_idx[code] = len(modules)
            modules.append(code)
        return mod_idx[code]

    def pack(e: dict) -> list:
        main = next((g for g in e.get('observedGroups') or [] if g.get('role') == 'MAIN'), None)
        return [
            ACTIONS[e['action']],
            ri(e.get('requirement')),
            mi(e.get('moduleId')),
            e['budgetUsed'],
            e.get('targetDistanceBefore'),
            e.get('targetDistanceAfter'),
            e.get('decision') or e.get('stopReason') or '',
            e.get('attempt') or 0,
            -1 if main is None else int(bool(main['passed'])),
            [ri(x) for x in e.get('supplementsAdded') or []],
            [ri(x) for x in e.get('evidenceAdded') or []],
            e.get('planSteps') or 0,
        ]

    # Read and pack in one pass so only compact rows stay in memory (the until-completion log has 370k events).
    by_run: dict[tuple, list[tuple[int, list]]] = defaultdict(list)
    with gzip.open(events_file, 'rt', encoding='utf-8') as fh:
        for line in fh:
            e = json.loads(line)
            by_run[(e['profileId'], e['policy'], e['replicate'])].append((e['seq'], pack(e)))
    packed_runs: dict[tuple, list[list]] = {k: [row for _, row in sorted(v, key=lambda x: x[0])] for k, v in by_run.items()}
    del by_run

    replicates = report['replicates']
    checkpoints = report['checkpoints']
    until_completion = bool(manifest['primaryParameters'].get('untilCompletion'))

    # Parity check against the run's own report before anything is written.
    failures = []
    for p in report['profiles']:
        pid, base = p['profileId'], p['baselineTargetDistance']
        for pol in POLICIES:
            runs = [packed_runs.get((pid, pol, r), []) for r in range(1, replicates + 1)]
            if any(not evs for evs in runs):
                failures.append(f'{pid} {pol}: missing replicate events')
                continue
            final = sum(distance_at(evs, base, float('inf')) for evs in runs) / replicates
            if abs(final - p[f'{pol.lower()}FinalTargetDistance']) > TOLERANCE:
                failures.append(f'{pid} {pol}: final {final:.6f} != {p[pol.lower() + "FinalTargetDistance"]}')
            if not until_completion:
                for cp in checkpoints:
                    mean_d = sum(distance_at(evs, base, cp) for evs in runs) / replicates
                    want = p[f'{pol.lower()}TargetTrajectory'][str(cp)]
                    if abs(mean_d - want) > TOLERANCE:
                        failures.append(f'{pid} {pol} b={cp}: {mean_d:.6f} != {want}')
    if failures:
        raise SystemExit(f'{run_id}: replay does not reproduce report.json ({len(failures)} mismatches), first: {failures[:5]}')

    profiles = {}
    for p in report['profiles']:
        pid = p['profileId']
        profiles[pid] = {
            'roleLevel': p['roleLevel'],
            'gapBand': p['gapBand'],
            'targetRequirementCount': p['targetRequirementCount'],
            'initialGapCount': p['initialGapCount'],
            'baselineTargetDistance': p['baselineTargetDistance'],
            'runs': {pol: [packed_runs[(pid, pol, r)] for r in range(1, replicates + 1)] for pol in POLICIES},
            'reportFinal': {pol: p[f'{pol.lower()}FinalTargetDistance'] for pol in POLICIES},
        }

    skills = {s['id']: s['name'] for s in json.loads((CATALOG / 'skills.json').read_text())}
    titles = {m['id']: m['title'] for m in json.loads((CATALOG / 'modules.json').read_text())}
    return {
        'format': 'rq3-replay-1',
        'eventColumns': ['action', 'requirement', 'module', 'budgetUsed', 'dBefore', 'dAfter', 'decision',
                         'attempt', 'mainPassed', 'supplementsAdded', 'evidenceAdded', 'planSteps'],
        'runId': run_id,
        'experimentId': report['experimentId'],
        'baseSeed': report['baseSeed'],
        'replicates': replicates,
        'budget': manifest['primaryParameters']['budget'],
        'untilCompletion': until_completion,
        'checkpoints': checkpoints,
        'primaryParameters': manifest['primaryParameters'],
        'sourceEventsSha256': sha256(events_file),
        'sourceReportSha256': sha256(run_dir / 'report.json'),
        'requirements': requirements,
        'modules': modules,
        'skillNames': {code.split('|')[0]: skills.get(code.split('|')[0], code.split('|')[0]) for code in requirements},
        'moduleTitles': {m: titles.get(m, m) for m in modules},
        'profiles': profiles,
        # Aggregate outcomes exactly as the runner reported them (until-completion runs only).
        'completion': None if not report.get('completion') else {
            k: report['completion'][k] for k in ('safetyCap', 'hoursPerRetake', 'tieTolerance', 'totalStepsDefinition', 'outcomes', 'headToHead')
        },
    }


def main(argv: list[str]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for run_id in argv or DEFAULT_RUNS:
        data = build(run_id)
        target = OUT / f'{run_id}.json.gz'
        payload = json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
        target.write_bytes(gzip.compress(payload, compresslevel=9, mtime=0))
        print(f'{run_id}: parity OK, {len(data["profiles"])} profiles x {data["replicates"]} replicates -> '
              f'{target.relative_to(REPO)} ({target.stat().st_size / 1e6:.2f} MB, sha256 {sha256(target)[:12]})')


if __name__ == '__main__':
    main(sys.argv[1:])
