import { useState } from 'react'
import { Award, Layers, Target } from 'lucide-react'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { Button } from '../../../shared/components/ui/Button'
import { Heading } from '../../../shared/components/typography/Heading'
import type { readTeamCompetency } from './developmentApi'

type Props = { data: Awaited<ReturnType<typeof readTeamCompetency>>; copy: (en: string, vi: string) => string }
export function TeamCompetency({ data, copy }: Props) {
  const [sort, setSort] = useState('common'), [page, setPage] = useState(0)
  const rows = [...data.skills].filter(s => sort !== 'gap' || s.missing > 0).sort((a, b) =>
    (sort === 'gap' ? b.missing - a.missing : sort === 'rare' ? a.holders - b.holders : b.holders - a.holders) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  const pages = Math.max(1, Math.ceil(rows.length / 4)), current = Math.min(page, pages - 1)
  const headers = [copy('Skill', 'Kỹ năng'), copy('Holders', 'Số người có'), copy('Foundation', 'Cơ bản'), copy('Intermediate', 'Trung cấp'), copy('Advanced', 'Nâng cao'), copy('Below target', 'Chưa đạt mục tiêu')]
  return <div className="grid gap-3">
    <div className="ld-skills-kpis grid gap-3 sm:grid-cols-3">
      <StatCard title={copy('Recognized skills', 'Kỹ năng được công nhận')} value={data.skills.filter(s => s.holders > 0).length} icon={<Award size={16} />} />
      <StatCard title={copy('Target coverage', 'Mức đáp ứng mục tiêu')} value={data.requirements ? `${Math.round(100 * data.fulfilled / data.requirements)}%` : '—'} icon={<Target size={16} />}
        description={`${data.fulfilled}/${data.requirements} ${copy('requirements met', 'yêu cầu đã đạt')} · ${data.withoutTargetData} ${copy('without target data', 'người chưa có dữ liệu mục tiêu')}`} />
      <StatCard title={copy('Skills with target gaps', 'Kỹ năng còn thiếu so với mục tiêu')} value={data.skills.filter(s => s.missing > 0).length} icon={<Layers size={16} />} />
    </div>
    <section className="ld-panel">
      <div className="ld-panel-head"><div><Heading level={2} size="card">{copy('Skill coverage', 'Phân bố kỹ năng')}</Heading>
        <p className="text-muted-foreground text-sm">{copy('People with official evidence, by skill and level.', 'Số nhân viên có minh chứng chính thức theo kỹ năng và cấp độ.')}</p></div>
        <select className="rounded-md border bg-card px-2 py-1 text-sm" aria-label={copy('Rank skills by', 'Xếp hạng kỹ năng theo')} value={sort} onChange={e => { setSort(e.target.value); setPage(0) }}>
          <option value="common">{copy('Most widely held', 'Nhiều người có nhất')}</option><option value="rare">{copy('Least widely held', 'Ít người có nhất')}</option>
          <option value="gap">{copy('Most people below target', 'Nhiều người chưa đạt mục tiêu nhất')}</option>
        </select>
      </div>
      {rows.length ? <table className="ld-skill-table"><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.slice(current * 4, current * 4 + 4).map(s => <tr key={s.id}><th scope="row">{s.name}</th><td data-label={headers[1]}>{s.holders}/{data.employees} · {Math.round(100 * s.holders / data.employees)}%
          <span className="ld-holder-track" aria-hidden="true"><span style={{ width: `${100 * s.holders / data.employees}%` }} /></span></td>
          {s.levels.map((n, i) => <td data-label={headers[i + 2]} key={i}>{n}</td>)}<td data-label={headers[5]}>{s.missing}</td></tr>)}</tbody></table>
        : <p className="ld-chart-empty">{!data.employees ? copy('No employees match the filters.', 'Không có nhân viên phù hợp bộ lọc.') : sort === 'gap' ? copy('No gaps in available targets.', 'Không có khoảng cách trong các mục tiêu có dữ liệu.') : copy('No recognized skills or target requirements yet.', 'Chưa có kỹ năng được công nhận hoặc yêu cầu mục tiêu.')}</p>}
      {pages > 1 && <div className="flex items-center justify-end gap-3 text-sm"><Button size="sm" variant="outline" disabled={!current} onClick={() => setPage(current - 1)}>{copy('Previous', 'Trước')}</Button>
        <span>{current + 1} / {pages}</span><Button size="sm" variant="outline" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>{copy('Next', 'Sau')}</Button></div>}
    </section>
  </div>
}
