import { useState } from 'react'
import { ArrowRight, BookOpen, BriefcaseBusiness, Check, Fingerprint, ScanLine, Waypoints } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../shared/components/ui/PageHeader'
import { buttonVariants } from '../../shared/components/ui/Button'
import { useTranslation } from '../../shared/i18n/LanguageContext'
import './KnowledgeGraph.css'

const relations = [
  { id: 'Role', icon: BriefcaseBusiness, questions: [0, 1] },
  { id: 'Lesson', icon: BookOpen, questions: [1] },
  { id: 'Baseline', icon: ScanLine, questions: [1] },
  { id: 'Evidence', icon: Check, questions: [2] },
]

export function KnowledgeGraph() {
  const { t } = useTranslation()
  const text = (key: string) => t(`landing.${key}`)
  const [question, select] = useState(1)
  const copy = (part: 'Question' | 'Answer') => <span className="kg-copy">
    {[0,1,2].map(n => <span key={n} aria-hidden={n !== question}>{text(`kg${part}${n}`)}</span>)}
  </span>
  return <section id="platform" className="kg" aria-labelledby="graph-question">
    <div className="kg-inner">
      <div className="kg-intro">
        <div className="kg-kicker"><Waypoints size={17} />{text('kgCategory')}</div>
        <div id="graph-question"><PageHeader title={copy('Question')} /></div>
        <p aria-live="polite" aria-atomic="true">{copy('Answer')}</p>
        <Link to="/guest/register" className={buttonVariants({size:'lg'})}>{text('register')}<ArrowRight size={16} /></Link>
      </div>
      <div className="kg-sheet">
        <div className="kg-legend"><span><Fingerprint size={16} />{text('kgExample')}</span><span>KG / 0{question+1}</span></div>
        <div className="kg-map">
          <div className="kg-core"><Waypoints size={24} /><small>{text('kgSkill')}</small><strong>{text('kgFocus')}</strong></div>
          {relations.map(({id, icon: Icon, questions}, index) => {
            const active = questions.includes(question)
            const x = index%2 ? 80 : 20
            const upper = index < 2
            const d = `M${x} ${upper ? 19 : 81} V${upper ? 30 : 70} Q${x} ${upper ? 36 : 64} ${index%2 ? 76 : 24} ${upper ? 36 : 64} H${index%2 ? 59 : 41} Q50 ${upper ? 36 : 64} 50 50`
            return <div key={id} className={`kg-branch branch-${index}`} data-active={active}>
              <svg className="kg-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d={d} />
                {active && <path key={question} d={d} pathLength="1" className="kg-trace" />}
              </svg>
              <span className="kg-verb">{text(`kgVerb${id}`)}</span>
              <div className="kg-node"><div><Icon size={16} /><small>{text(`kgType${id}`)}</small></div>
                <strong>{text(`kgName${id}`)}</strong></div>
            </div>
          })}
        </div>
        <div className="kg-switch" role="group" aria-label={text('kgChoose')}>
          {[0,1,2].map(n => <button key={n} type="button" aria-pressed={n===question} onClick={() => select(n)}>
            <small>0{n+1}</small>{text(`kgQuestion${n}`)}<ArrowRight size={15} aria-hidden /></button>)}
        </div>
      </div>
    </div>
  </section>
}
