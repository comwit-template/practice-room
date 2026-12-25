'use client'

import type { Studio } from '@/lib/studio'
import { AdminSection, NumberInput, RowsEditor, TextInput, WeekEditor } from '@/services/admin/_components'

type Hours = Studio['hours']

/** 연습실이 여는 시간과 쉬는 날. 방의 시간은 이 안에서만 열린다. */
export function HoursSection({ hours, onChange }: { hours: Hours; onChange(change: Partial<Hours>): void }) {
  return (
    <AdminSection title="여는 시간과 쉬는 날" description="여기서 닫은 시간은 모든 방의 예약이 함께 닫혀요.">
      <WeekEditor week={hours.week} onChange={(week) => onChange({ week })} />
      <div>
        <p className="mb-1 text-label font-semibold">쉬는 날</p>
        <p className="mb-4 text-body-sm text-muted-foreground">해마다 쉬는 날은 12-25, 그해만 쉬는 날은 2027-02-08처럼 적어 주세요.</p>
        <RowsEditor rows={hours.closures} noun="쉬는 날" blank={() => ({ day: '', name: '' })} onChange={(closures) => onChange({ closures })}>
          {(row, change) => (
            <>
              <TextInput label="날짜" value={row.day} placeholder="12-25" onChange={(day) => change({ day: day.trim() })} />
              <TextInput label="까닭" value={row.name} onChange={(name) => change({ name })} />
            </>
          )}
        </RowsEditor>
      </div>
    </AdminSection>
  )
}

export function BookingSection({ booking, onChange }: { booking: Studio['booking']; onChange(change: Partial<Studio['booking']>): void }) {
  return (
    <AdminSection title="예약 받기" description="앞뒤 예약 사이는 준비와 정리 시간을 더한 만큼 비워요. 이미 받은 예약은 받을 때의 시간을 그대로 지켜요.">
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberInput label="준비 시간" unit="분" value={booking.before} helperText="시작하기 전에 비워요." onChange={(before) => onChange({ before })} />
        <NumberInput label="정리 시간" unit="분" value={booking.after} helperText="끝난 뒤에 비워요." onChange={(after) => onChange({ after })} />
        <NumberInput label="시작 시각 간격" unit="분" value={booking.step} helperText="30이면 9:00, 9:30, 10:00으로 보여요." onChange={(step) => onChange({ step })} />
        <NumberInput label="이용 시간 단위" unit="분" value={booking.unit} helperText="30이면 30분씩 늘려요." onChange={(unit) => onChange({ unit })} />
        <NumberInput label="적어도 몇 분 뒤부터" unit="분" value={booking.lead} helperText="120이면 지금부터 두 시간 뒤부터 받아요." onChange={(lead) => onChange({ lead })} />
        <NumberInput label="몇 달 뒤까지" unit="달" value={booking.months} helperText="여덟 주를 모두 받으려면 세 달로 두세요." onChange={(months) => onChange({ months })} />
      </div>
    </AdminSection>
  )
}
