import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * The school a Super Admin is currently managing. While set, every management page works on that
 * school only and the whole panel wears its theme. Kept per browser tab.
 */
interface SchoolScopeState {
  schoolId: string | null
  enter: (schoolId: string) => void
  exit: () => void
}

export const useSchoolScope = create<SchoolScopeState>()(
  persist(
    (set) => ({ schoolId: null, enter: (schoolId) => set({ schoolId }), exit: () => set({ schoolId: null }) }),
    { name: 'asgg-school-scope', storage: createJSONStorage(() => sessionStorage) },
  ),
)
