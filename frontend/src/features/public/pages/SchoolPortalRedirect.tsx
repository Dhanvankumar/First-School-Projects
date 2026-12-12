import { Navigate, useLocation, useParams } from 'react-router'
import { FullPageLoader } from '@/components/common/FullPageLoader'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'

/**
 * `/schools/:id/admin` — the "Manage content" button on a school's card. Visitors sign in first;
 * a School Admin lands in their own school's content area, a Super Admin in the chosen school's.
 */
export function SchoolPortalRedirect() {
  const { schoolId = '' } = useParams()
  const location = useLocation()
  const status = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  const enter = useSchoolScope((s) => s.enter)

  if (status === 'bootstrapping') return <FullPageLoader label="Opening the school portal" />
  if (status === 'anonymous' || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role === 'SUPER_ADMIN') {
    enter(schoolId)
    return <Navigate to="/super-admin/content" replace />
  }
  if (user.role === 'SCHOOL_ADMIN' && user.schoolId === schoolId) return <Navigate to="/school-admin/content" replace />
  return <Navigate to="/403" replace />
}
