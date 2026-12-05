import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, type Browser, type BrowserContext, type Cookie, type Locator, type Page } from '@playwright/test'

/*
 * Shared recorder for feature evidence videos (documents/testing/evidence/<workflow>).
 * One video per feature: every functional test case opens with a section card, each procedure step is captioned,
 * the expected results are outlined in green with a PASS banner, and a summary card pauses between test cases.
 * Overlays are aria-hidden so they never affect role-based locators.
 */

export type EvidenceCase = {
  id: string
  title: string
  preconditions: string[]
  expected: string[]
}

type OverlayApi = {
  card: (eyebrow: string, title: string, sections: [string, string[]][], accent: string) => void
  hideCard: () => void
  step: (text: string | null) => void
  banner: (text: string | null) => void
  clearProof: () => void
}
type OverlayWindow = { evidence: OverlayApi }

const OVERLAY_INIT = () => {
  localStorage.setItem('app_language', 'en')
  const element = (id: string, css: string) => {
    let node = document.getElementById(id)
    if (!node) {
      node = document.createElement('div')
      node.id = id
      node.setAttribute('aria-hidden', 'true')
      node.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;font-family:system-ui,sans-serif;${css}`
      document.documentElement.appendChild(node)
    }
    return node
  }
  const api: OverlayApi = {
    card(eyebrow, title, sections, accent) {
      const node = element('evidence-card', 'inset:0;display:flex;align-items:center;justify-content:center;'
        + 'background:rgba(15,23,42,.78)')
      node.style.display = 'flex'
      node.innerHTML = ''
      const box = document.createElement('div')
      box.style.cssText = `background:#fff;color:#0F172A;border-radius:14px;padding:26px 32px;width:820px;`
        + `max-height:86vh;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35);border-top:6px solid ${accent}`
      const add = (text: string, css: string) => {
        const line = document.createElement('div')
        line.textContent = text
        line.style.cssText = css
        box.appendChild(line)
      }
      add(eyebrow, `font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${accent}`)
      add(title, 'font-size:24px;font-weight:700;margin:6px 0 14px;line-height:1.3')
      for (const [heading, lines] of sections) {
        add(heading, 'font-size:12px;font-weight:700;color:#64748B;margin-top:10px;letter-spacing:.05em')
        for (const text of lines) add(`• ${text}`, 'font-size:15px;line-height:1.45;margin-top:3px')
      }
      node.appendChild(box)
    },
    hideCard() {
      const node = document.getElementById('evidence-card')
      if (node) node.style.display = 'none'
    },
    step(text) {
      if (text) sessionStorage.setItem('evidence-step', text)
      else sessionStorage.removeItem('evidence-step')
      const node = element('evidence-step', 'left:12px;bottom:12px;background:rgba(15,23,42,.92);color:#fff;'
        + 'font-size:15px;font-weight:600;line-height:1.4;padding:9px 16px;border-radius:8px;max-width:78vw')
      node.style.display = text ? 'block' : 'none'
      node.textContent = text ?? ''
    },
    banner(text) {
      const node = element('evidence-banner', 'right:12px;top:12px;background:#16A34A;color:#fff;font-size:15px;'
        + 'font-weight:600;line-height:1.5;padding:12px 18px;border-radius:10px;max-width:46vw;white-space:pre-line;'
        + 'box-shadow:0 8px 24px rgba(22,163,74,.35)')
      node.style.display = text ? 'block' : 'none'
      node.textContent = text ?? ''
    },
    clearProof() {
      document.querySelectorAll('[data-evidence-proof]').forEach(item => {
        item.setAttribute('style', item.getAttribute('data-evidence-proof') ?? '')
        item.removeAttribute('data-evidence-proof')
      })
    },
  }
  Object.assign(window, { evidence: api })
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = '[data-sensitive]{filter:blur(6px)}'
    document.head.appendChild(style)
    const saved = sessionStorage.getItem('evidence-step')
    if (saved) api.step(saved)
  })
}

export class EvidenceRecorder {
  readonly page: Page
  private readonly context: BrowserContext
  private readonly evidenceDir: string
  private readonly pause: number
  private currentCase: EvidenceCase | null = null
  private stepNumber = 0
  private lastCaption: string | null = null

  private constructor(context: BrowserContext, page: Page, evidenceDir: string, pause: number) {
    this.context = context
    this.page = page
    this.evidenceDir = evidenceDir
    this.pause = pause
  }

  static async start(browser: Browser, baseURL: string | undefined, rawVideoDir: string | undefined, evidenceDir: string, pause: number) {
    const context = await browser.newContext({
      baseURL, viewport: { width: 1280, height: 800 },
      recordVideo: rawVideoDir ? { dir: rawVideoDir, size: { width: 1280, height: 800 } } : undefined,
    })
    await context.addInitScript(OVERLAY_INIT)
    const page = await context.newPage()
    return new EvidenceRecorder(context, page, evidenceDir, pause)
  }

  // Signs the recorded browser into a session prepared outside the recording.
  async useSession(cookies: Cookie[]) {
    await this.context.clearCookies()
    await this.context.addCookies(cookies)
  }

  private card(eyebrow: string, title: string, sections: [string, string[]][], accent: string) {
    return this.page.evaluate(([e, t, s, a]) => (window as unknown as OverlayWindow).evidence.card(e, t, s, a),
      [eyebrow, title, sections, accent] as const)
  }

  private hideCard() {
    return this.page.evaluate(() => (window as unknown as OverlayWindow).evidence.hideCard())
  }

  private caption(text: string | null) {
    return this.page.evaluate(value => (window as unknown as OverlayWindow).evidence.step(value), text)
  }

  async intro(feature: string, cases: EvidenceCase[], workflow = 'TC-WF01') {
    await this.card(`Test evidence · ${workflow}`, feature,
      [['FUNCTIONAL TEST CASES IN THIS VIDEO', cases.map(c => `${c.id} — ${c.title}`)]], '#0F172A')
    await this.page.waitForTimeout(this.pause * 1.5)
    await this.hideCard()
  }

  async section(index: number, total: number, c: EvidenceCase, testData: string[]) {
    this.currentCase = c
    this.stepNumber = 0
    await this.card(`Section ${index} of ${total}`, `${c.id} — ${c.title}`,
      [['PRE-CONDITIONS', c.preconditions], ['TEST DATA', testData], ['EXPECTED RESULTS', c.expected]], '#EA580C')
    await this.page.waitForTimeout(this.pause * 2)
    await this.hideCard()
  }

  // Re-applies the current caption after a cross-origin navigation (sessionStorage only restores it per origin).
  async recaption() {
    await this.caption(this.lastCaption)
  }

  async step(text: string) {
    this.stepNumber += 1
    this.lastCaption = `${this.currentCase?.id ?? ''} · Step ${this.stepNumber}: ${text}`
    await this.caption(this.lastCaption)
    await this.page.waitForTimeout(700)
  }

  async highlight(proofs: Locator[]) {
    for (const proof of proofs) {
      const target = proof.first()
      await expect(target).toBeVisible()
      await target.evaluate(node => {
        const element = node as HTMLElement
        element.setAttribute('data-evidence-proof', element.getAttribute('style') ?? '')
        element.style.outline = '3px solid #16A34A'
        element.style.outlineOffset = '3px'
        element.style.boxShadow = '0 0 0 8px rgba(22,163,74,.22)'
        element.scrollIntoView({ block: 'nearest' })
      })
    }
  }

  // Outlines the proof elements and shows which expected result they satisfy; the screenshot is kept as evidence.
  async expectedMet(expected: string, proofs: Locator[], screenshotName: string) {
    await this.highlight(proofs)
    await this.page.evaluate(text => (window as unknown as OverlayWindow).evidence.banner(text), `✔ Expected: ${expected}`)
    await this.page.waitForTimeout(this.pause)
    mkdirSync(path.join(this.evidenceDir, 'screenshots'), { recursive: true })
    await this.page.screenshot({ path: path.join(this.evidenceDir, 'screenshots', `${screenshotName}.png`) })
    await this.page.evaluate(() => {
      const api = (window as unknown as OverlayWindow).evidence
      api.banner(null)
      api.clearProof()
    })
  }

  async passed(c: EvidenceCase) {
    this.lastCaption = null
    await this.caption(null)
    await this.card('Result · PASSED', `${c.id} — ${c.title}`,
      [['EXPECTED RESULTS VERIFIED', c.expected.map(text => `✔ ${text}`)]], '#16A34A')
    await this.page.waitForTimeout(this.pause * 1.5)
    await this.hideCard()
  }

  async finish(videoPath: string) {
    const video = this.page.video()
    await this.context.close()
    if (!video) return
    mkdirSync(path.dirname(videoPath), { recursive: true })
    await video.saveAs(videoPath)
  }
}
