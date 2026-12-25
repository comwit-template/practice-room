import { fn } from 'storybook/test'
import type { AdminStudioAPI } from '../../../src/services/admin/api/studio'
import { data } from './admin-data'

export const adminStudio = {
  find: fn<AdminStudioAPI['find']>(async () => structuredClone(data.studio)),
  save: fn<AdminStudioAPI['save']>(async (content) => {
    data.studio = structuredClone(content)
  }),
} satisfies AdminStudioAPI
