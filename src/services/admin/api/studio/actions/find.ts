'use server'

import { createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { questionRepository } from '@/server/repository'
import { readStudio, studioAction } from '@/server/studio'
import type { AdminStudioAPI } from '../types'

const _find: AdminStudioAPI['find'] = () =>
  studioAction(async () => {
    await requireAdmin()
    const [studio, questions] = await Promise.all([readStudio(), questionRepository.findAll()])
    return { studio, questions }
  })

export const find = createAction(_find)
