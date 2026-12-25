'use server'

import { dayLabel, kstToday, openSpans } from '@/lib/booking'
import { studioSchema, questionsSchema } from '@/lib/studio'
import { ActionError, createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { assertUploaded, studioAction, readStudio } from '@/server/studio'
import { bookingRepository, questionRepository, siteRepository } from '@/server/repository'
import type { AdminStudioAPI } from '../types'

const _save: AdminStudioAPI['save'] = (content) =>
  studioAction(async () => {
    await requireAdmin()
    const [studio, questions] = [studioSchema.parse(content.studio), questionsSchema.parse(content.questions)]
    assertUploaded(studio)
    // 예약이 남은 날을 모르고 쉬는 날로 바꾸지 않게 한다.
    const [before, upcoming] = await Promise.all([readStudio(), bookingRepository.upcomingDays(kstToday())])
    const lost = upcoming.find((day) => openSpans(before.hours, day).length && !openSpans(studio.hours, day).length)
    if (lost) throw new ActionError(`${dayLabel(lost)}에 예약이 있어요. 예약을 옮기거나 취소한 뒤 쉬는 날로 바꿔 주세요.`)
    await siteRepository.save(studio)
    await questionRepository.saveAll(questions)
  })

export const save = createAction(_save)
