import { useSearchParams } from 'react-router-dom'

export const ALL_SECTIONS = 'all'

/** The dashboard section kept in `?section=`; unknown values fall back to showing every section. */
export function useDashboardSection(sections: readonly string[]): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get('section')
  const current = raw && sections.includes(raw) ? raw : ALL_SECTIONS
  const select = (value: string) => setParams(previous => {
    const next = new URLSearchParams(previous)
    if (!value || value === ALL_SECTIONS) next.delete('section')
    else next.set('section', value)
    return next
  }, { replace: true })
  return [current, select]
}
