import { model, query } from '@comwit/state'
import { adminStudio, type StudioContent } from '@/services/admin/api/studio'
import type { AdminStudioState } from './types'

export const studio = model<AdminStudioState>({
  content: query<StudioContent | null>({ initialData: null, queryFn: () => adminStudio.find() }),
  busy: false,
})
