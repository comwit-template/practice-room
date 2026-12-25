'use client'

import type { Studio } from '@/lib/studio'
import { AdminSection, NumberInput, RowsEditor, TextInput } from '@/services/admin/_components'

type Series = Studio['series']

/** 여러 주를 이어서 예약할 때의 할인과 결제. 예약 화면과 요금, 서버의 총액이 모두 이 값을 쓴다. */
export function SeriesSection({ series, onChange }: { series: Series; onChange(change: Partial<Series>): void }) {
  return (
    <AdminSection title="여러 주 예약" description="한 번에 여덟 주까지 받아요. 할인은 정한 주 수부터 모든 주에 똑같이 빼고, 이미 받은 예약의 값은 바꾸지 않아요. 처음 들어 있는 할인과 결제 방법은 견본이니 바꿔 주세요.">
      <RowsEditor rows={series.discounts} noun="할인" blank={() => ({ weeks: 4, percent: 5 })} onChange={(discounts) => onChange({ discounts })}>
        {(row, change) => (
          <>
            <NumberInput label="몇 주부터" unit="주" value={row.weeks} onChange={(weeks) => change({ weeks })} />
            <NumberInput label="할인" unit="%" value={row.percent} onChange={(percent) => change({ percent })} />
          </>
        )}
      </RowsEditor>
      <TextInput label="결제 방법" multiline value={series.payment} helperText="신청하기 전에 취소 기준과 함께 보여 줘요." onChange={(payment) => onChange({ payment })} />
    </AdminSection>
  )
}
