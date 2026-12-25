import type { Query } from '@comwit/state'
import type { StudioContent } from '@/services/admin/api/studio'

export type { EditedQuestion, StudioContent } from '@/services/admin/api/studio'
export type AdminStudioState = { content: Query<StudioContent | null>; busy: boolean }
export type AdminStudioActions = { save(content: StudioContent): Promise<void> }
