import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Menu, Network, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { Heading } from '../../shared/components/typography/Heading'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../shared/components/ui/Accordion'
import { Button, buttonVariants } from '../../shared/components/ui/Button'
import { LanguageSwitcher } from '../../shared/components/ui/LanguageSwitcher'
import { useTranslation } from '../../shared/i18n/LanguageContext'
import { KnowledgeGraph } from './KnowledgeGraph'

const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-8'
const navLink = 'inline-flex min-h-11 items-center rounded-md px-3 text-body-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring'
const questions = ['Need', 'Resume', 'Workspace'] as const

export function GuestLandingPage() {
  const { t } = useTranslation()
  const tr = (key: string) => t(`landing.${key}`)
  const reduced = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const faqId = useId()
  const links = [['#platform', 'platform'], ['#getting-started', 'steps'], ['#questions', 'questions']] as const
  function closeMenu(e: KeyboardEvent) {
    if (e.key === 'Escape' && menuOpen) { setMenuOpen(false); trigger.current?.focus() }
  }
  return <div className="guest-story min-h-screen bg-background text-foreground" data-i18n-skip data-motion={reduced ? 'reduced' : 'standard'}>
    <a href="#landing-content" className="sr-only z-50 rounded-md bg-card p-3 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:ring-2 focus:ring-ring">{tr('skip')}</a>
    <header className="sticky top-0 z-40 border-b border-border bg-card" onKeyDown={closeMenu}>
      <div className={`${wrap} flex h-20 items-center justify-between gap-2`}>
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-semibold tracking-tight" aria-label="Adapt-Learn-Graph">
          <span className="grid size-9 place-items-center rounded-xl bg-secondary text-primary"><Network size={20} aria-hidden /></span>
          Adapt-Learn-Graph
        </Link>
        <nav aria-label={tr('navigation')} className="hidden items-center xl:flex">
          {links.map(([href,key]) => <a key={href} href={href} className={navLink}>{tr(key)}</a>)}
        </nav>
        <div className="hidden items-center gap-2 xl:flex"><LanguageSwitcher />
          <Link to="/login" className={navLink}>{tr('signIn')}</Link>
          <Link to="/guest/register" className={buttonVariants({size:'lg'})}>{tr('start')}<ArrowRight size={16} aria-hidden /></Link>
        </div>
        <Button ref={trigger} variant="ghost" size="icon" className="size-11 xl:hidden" aria-label={tr('menu')}
          aria-controls="landing-mobile-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(v => !v)}>
          {menuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
        </Button>
      </div>
      <nav id="landing-mobile-navigation" aria-label={tr('navigation')} hidden={!menuOpen}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-border bg-card p-4 shadow-md xl:hidden">
        <div className="flex flex-col">{links.map(([href,key]) =>
          <a key={href} href={href} className={navLink} onClick={() => setMenuOpen(false)}>{tr(key)}</a>)}
          <Link to="/login" className={navLink}>{tr('signIn')}</Link>
          <Link to="/guest/resume" className={navLink}>{tr('resume')}</Link>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><LanguageSwitcher />
          <Link to="/guest/register" className={buttonVariants({size:'lg'})}>{tr('start')}</Link>
        </div>
      </nav>
    </header>
    <main id="landing-content" tabIndex={-1} className="scroll-mt-20 outline-none">
      <KnowledgeGraph />
      <section id="getting-started" className="scroll-mt-20 bg-foreground py-14 text-background sm:py-20" aria-labelledby="steps-heading">
        <div className={wrap}>
          <Heading id="steps-heading" level={2} size="display" className="max-w-3xl tracking-tight !text-background">{tr('stepsTitle')}</Heading>
          <p className="mt-3 max-w-2xl text-lead">{tr('stepsDescription')}</p>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {['Details','Email','Secure'].map((step,i) => <li key={step} className="border-t border-background/35 pt-4">
              <span className="text-caption font-semibold tabular-nums">0{i+1}</span>
              <h3 className="mt-2 text-subsection font-semibold">{tr(`step${step}Title`)}</h3>
              <p className="mt-2 max-w-sm text-body-sm leading-relaxed">{tr(`step${step}Body`)}</p>
            </li>)}
          </ol>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/guest/register" className={buttonVariants({size:'lg'})}>{tr('register')}<ArrowRight size={16} aria-hidden /></Link>
            <Link to="/guest/resume" className="inline-flex min-h-11 items-center underline underline-offset-4">{tr('resume')}</Link>
          </div>
        </div>
      </section>
      <section id="questions" className={`${wrap} scroll-mt-24 py-14 sm:py-20`} aria-labelledby="questions-heading">
        <div className="mx-auto max-w-3xl">
          <Heading id="questions-heading" level={2} size="section">{tr('faqTitle')}</Heading>
          <Accordion defaultValue={['Need']} className="mt-5">
            {questions.map(key => <AccordionItem key={key} value={key} className="px-5">
              <AccordionTrigger id={`${faqId}-${key}`} aria-controls={`${faqId}-${key}-answer`} className="min-h-14 focus-visible:ring-2 focus-visible:ring-ring">
                {tr(`faq${key}Question`)}
              </AccordionTrigger>
              <AccordionContent id={`${faqId}-${key}-answer`} role="region" aria-labelledby={`${faqId}-${key}`} className="leading-relaxed motion-reduce:animate-none">{tr(`faq${key}Answer`)}</AccordionContent>
            </AccordionItem>)}
          </Accordion>
        </div>
      </section>
    </main>
    <footer className="border-t border-border bg-muted"><div className={`${wrap} grid gap-8 py-10 md:grid-cols-[1.6fr_1fr_1.2fr] sm:py-12`}>
      <div>
        <span aria-hidden="true" className="mb-4 flex w-16 items-center text-primary">
          <span className="size-2 rounded-full bg-current" /><span className="h-px flex-1 bg-current" /><Network size={16} />
        </span>
        <Link to="/" className="inline-flex min-h-11 items-center text-subsection font-semibold">Adapt-Learn-Graph</Link>
        <p className="max-w-xs text-body-sm text-foreground">{tr('footerTagline')}</p>
      </div>
      <nav aria-labelledby="footer-explore"><h2 id="footer-explore" className="mb-2 text-[length:var(--text-card)] font-semibold text-foreground">{tr('footerExplore')}</h2>
        <ul>{links.map(([href,key]) => <li key={href}><a className="inline-flex min-h-11 items-center text-body-sm hover:underline" href={href}>{tr(key)}</a></li>)}</ul>
      </nav>
      <nav aria-labelledby="footer-workspace"><h2 id="footer-workspace" className="mb-2 text-[length:var(--text-card)] font-semibold text-foreground">{tr('footerWorkspace')}</h2>
        <ul>{([['/guest/register','register'],['/guest/resume','resume'],['/login','signIn']] as const).map(([to,key]) =>
          <li key={to}><Link className="inline-flex min-h-11 items-center text-body-sm hover:underline" to={to}>{tr(key)}</Link></li>)}</ul>
      </nav>
    </div></footer>
  </div>
}
