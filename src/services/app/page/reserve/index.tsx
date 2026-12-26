'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { phoneSchema, readAnswers, type StudioView } from '@/lib/studio'
import { cn } from '@/lib/utils'
import { container, useRents } from '@/services/app/_components'
import { useBooking } from '@/services/app/state/booking'
import { useStudio } from '@/services/app/state/studio'
import { ConfirmStep } from './confirm-step'
import { NextBar } from './next-bar'
import { emptyPerson, PersonStep, type Person, type PersonErrors } from './person-step'
import { Steps } from './steps'
import { Summary } from './summary'
import { STEPS, useDraft } from './use-draft'
import { Board, WeeksStep } from './weeks-step'

export default function Reserve() {
  const studio = useStudio((state) => ({ view: state.view.suspend() }))
  return studio.view.data?.rooms.length ? <ReserveSteps view={studio.view.data as StudioView} /> : null
}

/** 시간 → 예약자 → 확인. 고른 것은 주소에, 예약자 정보는 이 화면에만 둔다. */
function ReserveSteps({ view }: { view: StudioView }) {
  const booking = useBooking((state) => ({ busy: state.busy, actions: state.actions }))
  const router = useRouter()
  const { calendar, failed } = useRents()
  // 고르는 규칙은 첫 화면과 같은 usePlan 이 맡는다.
  const draft = useDraft(view, calendar)
  const [person, setPerson] = useState<Person>(emptyPerson)
  const [errors, setErrors] = useState<PersonErrors>({})
  const { step, go, picked, minutes, people, price } = draft

  function checkPerson(): boolean {
    const phone = phoneSchema.safeParse(person.phone)
    const read = readAnswers(view.questions, person.answers)
    const found: PersonErrors = {
      name: person.name.trim() ? undefined : '이름을 적어 주세요.',
      phone: phone.success ? undefined : '전화번호를 확인해 주세요.',
      answers: 'error' in read ? read.error : undefined,
      agreed: person.agreed ? undefined : '신청하려면 동의가 필요합니다.',
    }
    setErrors(found)
    const first = (['name', 'phone', 'answers', 'agreed'] as const).find((key) => found[key])
    if (first) document.getElementById(`person-${first}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    return !first
  }

  async function next() {
    if (step === 'person' && !checkPerson()) return
    if (step !== 'confirm') return go({ week: null, step: STEPS[STEPS.indexOf(step) + 1] }, 'push')
    // 새로 고치면 예약자 정보만 비므로 그 단계로 돌려보낸다.
    if (!person.agreed || !checkPerson()) return go({ step: 'person' }, 'push')
    const weeks = picked.map(({ room, day, start }) => ({ roomId: room.id, day, start }))
    const sent = await booking.actions.request({ ...person, weeks, minutes, people, total: price.total, agreed: true })
    if (sent) router.push('/booking')
    // 그 사이 찬 주가 있으면 달력을 새로 읽었으니 자리로 돌아가 그 주만 다시 고르게 한다.
    else go({ step: 'weeks' }, 'push')
  }

  const bar = { step, busy: booking.busy, draft, onNext: next }
  return (
    <>
      <div className={cn(container, 'pt-1 pb-1 md:pt-2')}><Steps draft={draft} /></div>
      {step === 'weeks' ? <Board draft={draft} /> : null}
      <div className={cn(container, 'grid gap-10 pb-36 lg:grid-cols-[1fr_20rem] lg:gap-14 lg:pb-28 xl:gap-20', step !== 'weeks' && 'pt-5 md:pt-8')}>
        <div className="min-w-0">
          {failed ? <p role="alert" className="mt-5 text-body text-destructive">{failed}</p> : null}
          {step === 'weeks' ? <WeeksStep studio={view.studio} rooms={view.rooms} draft={draft} /> : null}
          {step === 'person' ? (
            <PersonStep
              person={person}
              questions={view.questions}
              errors={errors}
              onChange={(change) => {
                setErrors({})
                setPerson((now) => ({ ...now, ...change }))
              }}
            />
          ) : null}
          {step === 'confirm' ? <ConfirmStep studio={view.studio} draft={draft} person={person} questions={view.questions} /> : null}
        </div>
        <Summary {...bar} />
      </div>
      <NextBar {...bar} />
    </>
  )
}
