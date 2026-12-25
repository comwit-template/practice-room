import type { QuestionInput, Studio } from '@/lib/studio'

/** 새로 더한 질문은 id 가 null 이다. */
export type EditedQuestion = QuestionInput & { id: string | null }
export type StudioContent = { studio: Studio; questions: EditedQuestion[] }

export interface AdminStudioAPI {
  find: () => Promise<StudioContent>
  save: (content: StudioContent) => Promise<void>
}
