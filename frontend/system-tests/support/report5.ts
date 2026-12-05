import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { test, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test'

/*
 * Shared recording helpers for Report 5 system evidence (one video per TC, one test per UTCID).
 * Every UTCID opens with an input/expected card; the outcome is outlined and announced with a PASS banner,
 * or a red FAIL banner with the actual error when an assertion fails.
 */

export const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const OUT = path.resolve('test-results', 'report5-wf01')
const PAUSE = Number(process.env.REPORT5_PAUSE ?? 3000)
const TYPES = { N: 'Normal', A: 'Abnormal', B: 'Boundary' }
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g')

export type Case = { tc: string, id: string, type: 'N' | 'A' | 'B', title: string, input: string, expected: string }

type Overlay = {
  label: (text: string) => void
  card: (heading: string, title: string, input: string, expected: string) => void
  hideCard: () => void
  verdict: (text: string | null, failed?: boolean) => void
}
type OverlayWindow = { report5: Overlay }

// Caption, UTCID cards, verdict banner and proof highlight drawn into the recording; aria-hidden keeps them out of queries.
const RECORDING_INIT = () => {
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
  const overlay = {
    label(text: string) {
      sessionStorage.setItem('report5-label', text)
      const node = element('report5-label', 'left:12px;bottom:12px;background:rgba(15,23,42,.92);color:#fff;'
        + 'font-size:14px;font-weight:600;line-height:1.4;padding:8px 14px;border-radius:8px;max-width:70vw')
      node.textContent = text
    },
    card(heading: string, title: string, input: string, expected: string) {
      const node = element('report5-card', 'inset:0;display:flex;align-items:center;justify-content:center;'
        + 'background:rgba(15,23,42,.72)')
      node.style.display = 'flex'
      node.innerHTML = ''
      const box = document.createElement('div')
      box.style.cssText = 'background:#fff;color:#0F172A;border-radius:14px;padding:28px 32px;width:760px;'
        + 'box-shadow:0 20px 50px rgba(0,0,0,.35);border-top:6px solid #EA580C'
      const add = (text: string, css: string) => {
        const line = document.createElement('div')
        line.textContent = text
        line.style.cssText = css
        box.appendChild(line)
      }
      add(heading, 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#EA580C')
      add(title, 'font-size:24px;font-weight:700;margin:6px 0 18px')
      add('INPUT', 'font-size:12px;font-weight:700;color:#64748B')
      add(input, 'font-size:16px;margin:4px 0 14px')
      add('EXPECTED', 'font-size:12px;font-weight:700;color:#64748B')
      add(expected, 'font-size:16px;margin-top:4px')
      node.appendChild(box)
    },
    hideCard() {
      const node = document.getElementById('report5-card')
      if (node) node.style.display = 'none'
    },
    verdict(text: string | null, failed = false) {
      const color = failed ? '#DC2626' : '#16A34A'
      const node = element('report5-verdict', 'left:12px;bottom:58px;color:#fff;font-size:15px;font-weight:600;'
        + 'line-height:1.45;padding:10px 18px;border-radius:10px;max-width:70vw;white-space:pre-wrap')
      node.style.background = color
      node.style.boxShadow = `0 8px 24px ${failed ? 'rgba(220,38,38,.35)' : 'rgba(22,163,74,.35)'}`
      node.style.display = text ? 'block' : 'none'
      node.textContent = text ?? ''
      if (!text) document.querySelectorAll('[data-report5-proof]').forEach(item => {
        item.setAttribute('style', item.getAttribute('data-report5-proof') ?? '')
        item.removeAttribute('data-report5-proof')
      })
    },
  }
  Object.assign(window, { report5: overlay })
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = '[data-sensitive]{filter:blur(6px)}'
    document.head.appendChild(style)
    const saved = sessionStorage.getItem('report5-label')
    if (saved) overlay.label(saved)
  })
}

async function overlay(page: Page, run: 'label' | 'hideCard' | 'verdict' | 'card', ...args: (string | boolean | null)[]) {
  if (page.isClosed()) return
  // Pages outside the app (for example the Mailpit inbox) also run the init script, so the overlay is always present.
  await page.evaluate(([name, values]) => {
    const target = (window as unknown as OverlayWindow).report5 as unknown as Record<string, (...v: unknown[]) => void>
    target?.[name]?.(...values)
  }, [run, args] as const).catch(() => undefined)
}

// Green outline on the element proving the expected outcome; the original inline style is kept for restoring.
export async function mark(proof: Locator) {
  await proof.evaluate(node => {
    const element = node as HTMLElement
    element.setAttribute('data-report5-proof', element.getAttribute('style') ?? '')
    element.style.outline = '3px solid #16A34A'
    element.style.outlineOffset = '3px'
    element.style.boxShadow = '0 0 0 8px rgba(22,163,74,.22)'
    element.scrollIntoView({ block: 'nearest' })
  })
}

function claim(code: string) {
  // The first worker that records a TC in this run removes that TC's previous evidence; later parts keep it.
  const marker = path.join(OUT, 'claims', `${process.env.REPORT5_RUN ?? 'local'}-${code}`)
  if (existsSync(marker)) return
  mkdirSync(path.dirname(marker), { recursive: true })
  writeFileSync(marker, '')
  for (const folder of ['videos', 'screenshots']) {
    const dir = path.join(EVIDENCE, folder)
    if (!existsSync(dir)) continue
    for (const file of readdirSync(dir)) if (file.startsWith(`${code}.`) || file.startsWith(`${code}-`)) rmSync(path.join(dir, file))
  }
}

export type Recorder = {
  context: BrowserContext
  page: Page
  current?: Case
  intro: (c: Case) => Promise<void>
  caption: (note?: string) => Promise<void>
  prove: (verdict: string, proofs: Locator[], suffix?: string) => Promise<void>
  pause: (ms?: number) => Promise<void>
}

export function recordedCase(code: string): Recorder {
  const r = {} as Recorder
  r.caption = async (note = '') => {
    const c = r.current
    if (c) await overlay(r.page, 'label', `${c.tc} · ${c.id} [${c.type}] ${c.title}${note}`)
  }
  r.intro = async (c: Case) => {
    r.current = c
    await r.caption()
    await overlay(r.page, 'card', `${c.tc} · ${c.id} · ${TYPES[c.type]}`, c.title, c.input, c.expected)
    await r.page.waitForTimeout(PAUSE)
    await overlay(r.page, 'hideCard')
  }
  r.pause = (ms = PAUSE) => r.page.waitForTimeout(ms)
  r.prove = async (verdict, proofs, suffix = '') => {
    for (const proof of proofs) {
      if (await proof.count() > 0) await mark(proof.first())
    }
    await r.caption()
    await overlay(r.page, 'verdict', `✔ PASS — ${verdict}`)
    await r.page.waitForTimeout(PAUSE)
    mkdirSync(path.join(EVIDENCE, 'screenshots'), { recursive: true })
    // Viewport-only: full-page screenshots resize the viewport and shrink the recorded video frames.
    await r.page.screenshot({ path: path.join(EVIDENCE, 'screenshots', `${r.current?.tc}-${r.current?.id}${suffix}.png`) })
    await overlay(r.page, 'verdict', null)
  }
  test.beforeAll(async ({ browser, baseURL }) => {
    claim(code)
    r.context = await browser.newContext({
      baseURL, viewport: { width: 1280, height: 800 },
      recordVideo: { dir: path.join(OUT, 'videos-raw'), size: { width: 1280, height: 800 } },
    })
    await r.context.addInitScript(RECORDING_INIT)
    r.page = await r.context.newPage()
    await r.page.goto(process.env.REPORT5_START ?? '/').catch(() => undefined)
  })
  // Playwright requires fixture destructuring, even when this hook uses no fixtures.
  // eslint-disable-next-line no-empty-pattern
  test.afterEach(async ({}, testInfo: TestInfo) => {
    if (testInfo.status === testInfo.expectedStatus || !r.page || r.page.isClosed()) return
    const lines = (testInfo.error?.message ?? 'Failed').replace(ANSI, '').split('\n').map(line => line.trim()).filter(Boolean)
    const detail = lines.filter(line => /^(Expected|Received)/.test(line))
    const message = [lines[0].replace(/^Error: /, ''), ...detail].slice(0, 3).join('\n')
    await r.caption()
    await overlay(r.page, 'verdict', `✘ FAIL — ${message}`, true)
    await r.page.waitForTimeout(PAUSE).catch(() => undefined)
    mkdirSync(path.join(EVIDENCE, 'screenshots'), { recursive: true })
    await r.page.screenshot({ path: path.join(EVIDENCE, 'screenshots', `${r.current?.tc}-${r.current?.id}-FAIL.png`) }).catch(() => undefined)
    await overlay(r.page, 'verdict', null)
  })
  test.afterAll(async () => {
    const video = r.page?.video()
    await r.context?.close()
    if (!video) return
    mkdirSync(path.join(EVIDENCE, 'videos'), { recursive: true })
    let target = path.join(EVIDENCE, 'videos', `${code}.webm`)
    for (let part = 2; existsSync(target); part++) target = path.join(EVIDENCE, 'videos', `${code}-part${part}.webm`)
    await video.saveAs(target)
  })
  return r
}

export function psql(container: string, sql: string) {
  return promisify(execFile)('docker', ['exec', container, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-At',
    '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph', '-c', sql], { timeout: 30_000 })
}

export function docker(...args: string[]) {
  return promisify(execFile)('docker', args, { timeout: 120_000 })
}
