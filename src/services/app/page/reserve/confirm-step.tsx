'use client'

import { clock, dayLabel, lengthLabel, WEEKDAYS } from '@/lib/booking'
import { sampleSite } from '@/lib/site-mode'
import type { Question, Studio } from '@/lib/studio'
import { pageTitle, PayRules, SeriesTotal } from '@/services/app/_components'
import type { Person } from './person-step'
import { SampleNote, WeekRows } from './summary'
import type { Draft } from './use-draft'

export function ConfirmStep({ studio, draft, person, questions }: { studio: Studio; draft: Draft; person: Person; questions: Question[] }) {
  const { room, weekday, start, minutes, people, price, picked } = draft
  const rows = [
    ['기본 연습실', room.name],
    ['기본 시간', `매주 ${WEEKDAYS[weekday]}요일 ${clock(start!)} – ${clock(start! + minutes)}, ${lengthLabel(minutes)}`],
    ['기간', `${dayLabel(picked[0].day)}부터 ${dayLabel(picked.at(-1)!.day)}까지 ${picked.length}주`],
    ['인원', `${people}명`],
    ['예약자', [person.name, person.phone].filter(Boolean).join(' · ')],
    ...questions.flatMap(({ id, label }) => (person.answers[id] ? [[label, person.answers[id]]] : [])),
    ...(person.memo.trim() ? [['요청 사항', person.memo]] : []),
  ]
  return (
    <>
      <h1 className={pageTitle}>{picked.length}주 신청 내용 확인</h1>
      <SampleNote className="mt-3 lg:hidden" />
      <dl className="mt-7 border-t border-foreground">
        {rows.map(([name, value]) => (
          <div key={name} className="grid gap-0.5 border-b border-border py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-6">
            <dt className="text-label text-muted-foreground">{name}</dt>
            <dd className="text-body whitespace-pre-line tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="lg:hidden">
        <WeekRows draft={draft} className="mt-9" />
        <SeriesTotal {...price} />
      </div>
      <h2 className="mt-10 text-title-md font-semibold">결제와 취소</h2>
      <PayRules studio={studio} className="mt-3.5" />
      {!sampleSite ? <p className="mt-2 text-body text-pretty text-soft-foreground">연습실에서 신청 내용을 검토한 뒤 전화나 문자로 확정 여부를 안내합니다. 신청 시에는 결제하지 않습니다.</p> : null}
    </>
  )
}
