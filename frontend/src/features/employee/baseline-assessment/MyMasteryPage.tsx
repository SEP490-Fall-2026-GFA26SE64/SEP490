import { Navigate, useLocation } from 'react-router-dom'

/** Preserve bookmarks while Achievements owns the competency profile. */
export function MyMasteryPage() {
  const location = useLocation()
  return <Navigate replace to={{pathname:'/employee/my-skills',search:location.search,hash:'#competency-profile'}} />
}
