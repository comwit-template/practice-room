'use client'

import { useState } from 'react'
import { clock, minuteOf } from '@/lib/booking'
import { Button } from '@/lib/components/ui/button'
import { Label } from '@/lib/components/ui/label'
import { Switch } from '@/lib/components/ui/switch'
import { TextField } from '@/lib/components/ui/text-field'
import { TimePicker } from '@/lib/components/ui/time-picker'
import { roomSchema, type RoomInput } from '@/lib/studio'
import { fieldErrors } from '@/lib/form-errors'
import { ImageField, NumberInput, RowsEditor, TextInput, WeekEditor } from '@/services/admin/_components'
import { useAdminRoom } from '@/services/admin/state/room'

const filled = (list: string[]) => list.map((line) => line.trim()).filter(Boolean)
const NO_PHOTO = { url: '', width: 1536, height: 1024 }
const title = 'text-title-md font-medium'

export function RoomForm({ id, initial, onClose }: { id: string | null; initial: RoomInput; onClose(): void }) {
  const admin = useAdminRoom((state) => ({ busy: state.busy, actions: state.actions }))
  const [room, setRoom] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (change: Partial<RoomInput>) => {
    setErrors({})
    setRoom((now) => ({ ...now, ...change }))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!room.photos.length || room.photos.some(({ url }) => !url)) return setErrors({ photos: '사진을 골라 주세요. 쓰지 않는 칸은 지워 주세요.' })
    const value = { ...room, included: filled(room.included) }
    const found = fieldErrors(roomSchema, value)
    setErrors(found ?? {})
    if (!found && (await admin.actions.save(id, value))) onClose()
  }
  const problem = Object.values(errors)[0]

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-9 overflow-y-auto px-6 py-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="이름" value={room.name} onChange={(name) => set({ name })} error={errors.name} />
          <TextInput label="한 줄 소개" value={room.line} onChange={(line) => set({ line })} error={errors.line} />
          <div className="sm:col-span-2"><TextInput label="소개" multiline value={room.text} onChange={(text) => set({ text })} error={errors.text} /></div>
        </div>
        <section className="space-y-4">
          <h3 className={title}>요금과 정원</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput label="평일 한 시간" unit="원" value={room.price} onChange={(price) => set({ price })} error={errors.price} />
            <NumberInput label="토·일 한 시간" unit="원" value={room.weekendPrice} onChange={(weekendPrice) => set({ weekendPrice })} error={errors.weekendPrice} />
            <NumberInput label="최소 이용 시간" unit="분" value={room.minMinutes} helperText="60이면 한 시간부터 받아요." onChange={(minMinutes) => set({ minMinutes })} error={errors.minMinutes} />
            <NumberInput label="최대 이용 시간" unit="분" value={room.maxMinutes} onChange={(maxMinutes) => set({ maxMinutes })} error={errors.maxMinutes} />
            <NumberInput label="정원" unit="명" value={room.maxPeople} helperText="인원이 늘어도 요금은 같아요." onChange={(maxPeople) => set({ maxPeople })} error={errors.maxPeople} />
          </div>
        </section>
        <section className="space-y-4">
          <h3 className={title}>바닥, 신발, 소리</h3>
          <p className="text-body-sm text-muted-foreground">처음 들어 있는 크기, 정원, 신발과 소리 기준은 견본이에요. 실제 기준으로 바꿔 주세요.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="바닥" value={room.floor} placeholder="탄성 마루" onChange={(floor) => set({ floor })} error={errors.floor} />
            <TextInput label="신발 기준" value={room.shoes} placeholder="실내용 운동화, 맨발" onChange={(shoes) => set({ shoes })} error={errors.shoes} />
          </div>
          <Label className="flex min-h-11 items-center justify-between gap-3 text-body font-medium">
            소리를 줄이는 시각이 있어요
            <Switch checked={room.quietFrom !== null} onCheckedChange={(on) => set({ quietFrom: on ? 1320 : null })} />
          </Label>
          {room.quietFrom === null ? null : <TextField label="이 시각부터 줄여요"><TimePicker value={clock(room.quietFrom)} stepMinutes={10} onChange={(value) => set({ quietFrom: minuteOf(value) })} className="h-11 bg-card" /></TextField>}
        </section>
        <section className="space-y-4">
          <h3 className={title}>사진</h3>
          <p className="text-body-sm text-muted-foreground">가로 3:2로 준비해 주세요. 첫 장이 목록과 방 맨 위에 크게 나와요.</p>
          <RowsEditor rows={room.photos.map((image) => ({ image }))} noun="사진" blank={() => ({ image: NO_PHOTO })} onChange={(rows) => set({ photos: rows.map(({ image }) => image) })}>
            {(row, change) => <ImageField label="사진 (가로 3:2)" image={row.image.url ? row.image : null} onChange={(image) => image && change({ image })} />}
          </RowsEditor>
          {errors.photos ? <p role="alert" className="text-caption text-destructive">{errors.photos}</p> : null}
        </section>
        <section className="space-y-4">
          <h3 className={title}>공간 정보</h3>
          <RowsEditor rows={room.specs} noun="항목" blank={() => ({ name: '', value: '' })} onChange={(specs) => set({ specs })}>
            {(row, change) => (
              <>
                <TextInput label="이름" value={row.name} placeholder="면적" onChange={(name) => change({ name })} />
                <TextInput label="값" value={row.value} placeholder="120㎡" onChange={(value) => change({ value })} />
              </>
            )}
          </RowsEditor>
          <TextInput label="요금에 들어 있는 것" multiline helperText="한 줄에 하나씩 적어 주세요." value={room.included.join('\n')} onChange={(value) => set({ included: value.split('\n') })} error={errors.included} />
        </section>
        <section className="space-y-3">
          <h3 className={title}>여는 시간</h3>
          <p className="text-body-sm text-muted-foreground">연습실이 쉬는 날은 저절로 빠져요. 하루만 비울 때는 시간 막기에서 정해 주세요.</p>
          <WeekEditor week={room.week} onChange={(week) => set({ week })} />
          {errors.week ? <p role="alert" className="text-caption text-destructive">{errors.week}</p> : null}
        </section>
        <Label className="flex min-h-11 items-center justify-between gap-3 text-body font-medium">
          사이트에 보이고 예약 받기
          <Switch checked={room.active} onCheckedChange={(active) => set({ active })} />
        </Label>
      </div>
      <div className="border-t border-border px-6 py-4">
        {problem ? <p role="alert" className="mb-3 text-label text-destructive">{problem}</p> : null}
        <div className="flex gap-3">
          <Button type="submit" disabled={admin.busy} className="h-12 flex-1">{admin.busy ? '저장하는 중…' : '저장'}</Button>
          <Button type="button" variant="outline" className="h-12 bg-card px-6" onClick={onClose}>닫기</Button>
        </div>
      </div>
    </form>
  )
}
