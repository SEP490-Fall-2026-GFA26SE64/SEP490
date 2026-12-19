import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const project = 'sep490-report5-wf05-r2'
const system = process.argv[2] === '--system'
assert.ok(process.argv.length === 2 || (system && process.argv.length === 3), 'Usage: prepareWf05Nfr.mjs [--system]')
const org = 'e0000000-0000-0000-0000-000000000001'
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
for (const service of ['postgres', 'web']) {
  const name = docker('ps', '--filter', `label=com.docker.compose.project=${project}`,
    '--filter', `label=com.docker.compose.service=${service}`, '--format', '{{.Names}}')
  assert.equal(name, `${project}-${service}-1`, 'Use only the dedicated running Report 5 WF05 stack')
}
assert.equal(docker('port', `${project}-web-1`, '5173'), '127.0.0.1:28088')
const sql = input => execFileSync('docker', ['exec', '-i', `${project}-postgres-1`, 'psql',
  '-XqAt', '-v', 'ON_ERROR_STOP=1', '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph'],
{ input, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trim()

const published = new Map(JSON.parse(sql(`SELECT json_agg(json_build_array(i.item_version_id, i.response_schema->'options'))
  FROM platform.item_version i JOIN platform.assessment_item_knowledge_mapping m USING(item_version_id)
  WHERE m.organization_id='${org}' AND i.publication_state='PUBLISHED'`)))
const answers = {}
const manifests = ['knowledge-question-bank.json', 'app-dev-mandatory-questions-v1.json']
for (const filename of manifests) {
  const manifest = JSON.parse(readFileSync(new URL(`../../backend/src/main/resources/db/seed/${filename}`, import.meta.url)))
  assert.equal(manifest.developmentOnly, true)
  assert.equal(manifest.publicationSource, 'DEVELOPMENT_SEED')
  if (!system && filename === manifests[1] && manifest.items.every(item => !published.has(item.versionId))) continue
  for (const { versionId, content } of manifest.items) {
    const options = published.get(versionId)
    assert.ok(options, `Missing synthetic version ${versionId}`)
    const correct = options.filter(option => option.text === content.options[content.correctAnswer])
    assert.equal(correct.length, 1, `Synthetic options differ for ${versionId}`)
    answers[versionId] = correct[0].id
  }
}
assert.ok(Object.keys(answers).length > 0)

const run = randomUUID()
const keys = system ? ['lock', 'approve', 'reject', 'supplement', 'veto', 'qualify', 'mandatory', 'e2e', 'riasec', 'riasec-peer']
  : Array.from({ length: 6 }, (_, index) => `nfr-${index}`)
const learners = Object.fromEntries(keys.map((key, index) => [key,
  { email: `wf05-${system ? 'system' : 'nfr'}-${run}-${index}@example.invalid`, role: 'Application Developer', level: 'Middle' }]))
const foundation = skillId => ({ skillId, knowledgeLevel: 'FOUNDATION' })
const certificateTarget = { skillId: 'MS-FS12', knowledgeLevel: 'INTERMEDIATE' }
const core = foundation('MS-CORE02'), fs = foundation('MS-FS03')
const baselineGaps = [core, fs, certificateTarget]
if (system) {
  for (const [key, gaps] of Object.entries({ approve: [fs], supplement: [fs], veto: [core, fs],
    qualify: [core, certificateTarget], mandatory: [core, certificateTarget], e2e: baselineGaps })) learners[key].baselineGaps = gaps
}
// Use only the isolated demo Employee's sign-in and placement. Never copy a selection, attempt or evidence.
const rows = Object.values(learners).map(({ email }, i) => `('${randomUUID()}'::uuid,'${randomUUID()}'::uuid,'${email}','WF05 ${system ? 'System' : 'NFR'} ${i}')`)
sql(`BEGIN;
  CREATE TEMP TABLE fresh(id uuid, membership uuid, email text, name text) ON COMMIT DROP;
  INSERT INTO fresh VALUES ${rows.join(',')};
  CREATE TEMP TABLE template ON COMMIT DROP AS
    SELECT a.password_hash,m.department_id,m.job_position_reference_id FROM platform.account a
    JOIN platform.organization_membership m USING(account_id) JOIN platform.organization_membership_role r USING(membership_id)
    WHERE a.organization_id='${org}' AND m.organization_id=a.organization_id AND a.active AND m.active
      AND a.normalized_identifier='employee@technova.com' AND r.role_code='EMPLOYEE'
      AND m.department_id IS NOT NULL AND m.job_position_reference_id IS NOT NULL;
  DO $$ BEGIN IF (SELECT count(*) FROM template) <> 1 THEN RAISE EXCEPTION 'Missing isolated Employee template'; END IF; END $$;
  INSERT INTO platform.account(account_id,organization_id,identifier,normalized_identifier,password_hash,active)
    SELECT id,'${org}',email,email,password_hash,true FROM fresh CROSS JOIN template;
  INSERT INTO platform.workspace_account_profile(account_id,full_name,email_verified_at) SELECT id,name,now() FROM fresh;
  INSERT INTO platform.organization_membership(membership_id,account_id,organization_id,active,department_id,job_position_reference_id,created_at,updated_at)
    SELECT membership,id,'${org}',true,department_id,job_position_reference_id,now(),now() FROM fresh CROSS JOIN template;
  INSERT INTO platform.organization_membership_role(membership_id,role_code) SELECT membership,'EMPLOYEE' FROM fresh;
  COMMIT;`)
if (system) {
  const email = sql(`SELECT a.normalized_identifier FROM platform.account a WHERE a.organization_id='${org}'
    AND a.active AND a.normalized_identifier LIKE 'wf05-nfr-%@example.invalid'
    AND EXISTS (SELECT 1 FROM platform.skill_knowledge_evidence e WHERE e.organization_id=a.organization_id
      AND e.learner_id=a.account_id AND e.skill_id='MS-FS12' AND e.source_kind='CERTIFICATE')
    ORDER BY a.created_at DESC LIMIT 1`)
  if (email) learners.change = { email, role: 'Application Developer', level: 'Junior' }
}
const file = join(mkdtempSync(join(tmpdir(), 'wf05-fixture-')), 'fixture.json')
writeFileSync(file, JSON.stringify({ learners, answers, certificateTarget, ...(system ? { baselineGaps } : {}) }),
  { mode: 0o600, flag: 'wx' })
console.log(file)
