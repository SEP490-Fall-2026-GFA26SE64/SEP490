import { Navigate, useLocation } from 'react-router-dom'

function riasecLocation(search = '', hash = '') {
  const params = new URLSearchParams(search)
  params.delete('tab')
  if (params.get('take') === 'riasec') params.delete('take')
  return { pathname: '/employee/riasec', search: params.toString(), hash }
}
export function RiasecRedirect() {
  const location = useLocation()
  return <Navigate to={riasecLocation(location.search, location.hash)} state={location.state} replace />
}
