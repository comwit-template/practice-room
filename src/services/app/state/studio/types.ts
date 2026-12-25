import type { Query } from '@comwit/state'
import type { StudioView } from '@/lib/studio'

export type StudioState = { view: Query<StudioView | null> }
export type StudioActions = { refresh(): Promise<void> }
