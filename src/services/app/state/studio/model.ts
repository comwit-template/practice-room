import { model, query } from '@comwit/state'
import type { StudioView } from '@/lib/studio'
import { studioApi } from '../source'
import type { StudioState } from './types'

export const studio = model<StudioState>({
  view: query<StudioView | null>({ initialData: null, queryFn: () => studioApi.find() }),
})
