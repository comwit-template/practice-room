'use client'

import { useState } from 'react'
import { Button } from '@/lib/components/ui/button'
import { Checkbox } from '@/lib/components/ui/checkbox'
import { Label } from '@/lib/components/ui/label'
import { studioSchema, questionsSchema, type Studio } from '@/lib/studio'
import { AdminSection, ImageField, PickChips, RowsEditor, TextInput } from '@/services/admin/_components'
import type { StudioContent, EditedQuestion } from '@/services/admin/state/studio'
import { BookingSection, HoursSection } from './hours-section'
import { SeriesSection } from './series-section'

/** 어느 묶음이 잘못됐는지 사람이 읽는 이름으로 알려 준다. */
const PLACES: Record<string, string> = {
  name: '첫 화면', koreanName: '첫 화면', hero: '첫 화면', scenes: '연습하는 모습', pieces: '방에 들어 있는 것', roomNote: '방 기준 안내', series: '여러 주 예약',
  priceNote: '요금과 취소', refunds: '요금과 취소', hours: '여는 시간과 쉬는 날', booking: '예약 받기', guides: '쓰시기 전에', location: '오시는 길', contact: '연락처',
}
const KINDS = { choice: '고르기', text: '적기' } as const
const filled = (list: string[]) => list.map((line) => line.trim()).filter(Boolean)

export function StudioForm({ initial, busy, onSave }: { initial: StudioContent; busy: boolean; onSave(content: StudioContent): Promise<void> }) {
  const [studio, setStudio] = useState(initial.studio)
  const [questions, setQuestions] = useState<EditedQuestion[]>(initial.questions)
  const [error, setError] = useState<string | null>(null)
  const put = (change: Partial<Studio>) => {
    setError(null)
    setStudio((now) => ({ ...now, ...change }))
  }
  /** 묶음 하나의 일부만 바꾼다. */
  const set = <K extends 'hero' | 'series' | 'hours' | 'booking' | 'location' | 'contact'>(key: K, change: Partial<Studio[K]>) => {
    setError(null)
    setStudio((now) => ({ ...now, [key]: { ...now[key], ...change } }))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = studioSchema.safeParse(studio)
    if (!parsed.success) {
      const [issue] = parsed.error.issues
      return setError(`${PLACES[String(issue.path[0])] ?? ''}: ${issue.message}`)
    }
    const asked = questionsSchema.safeParse(questions.map((question) => ({ ...question, options: question.kind === 'choice' ? filled(question.options) : [] })))
    if (!asked.success) return setError(`예약할 때 묻는 것: ${asked.error.issues[0].message}`)
    setError(null)
    await onSave({ studio: parsed.data, questions: asked.data })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <AdminSection title="첫 화면" description="바닥 사진은 천장에서 똑바로 내려다보고 찍어 주세요. 가운데가 비어 있어야 자리 여덟 개가 잘 보여요.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="영어 이름" value={studio.name} helperText="바닥을 가로지르는 로고 글자예요." onChange={(name) => put({ name })} />
          <TextInput label="한글 이름" value={studio.koreanName} onChange={(koreanName) => put({ koreanName })} />
          <TextInput label="첫 화면 글" value={studio.hero.title} onChange={(title) => set('hero', { title })} />
          <TextInput label="맨 아래 글" value={studio.hero.text} helperText="홈 맨 아래 바닥 위에 놓여요." onChange={(text) => set('hero', { text })} />
          <ImageField label="넓은 화면의 바닥 (가로 16:9)" image={studio.hero.image} onChange={(image) => image && set('hero', { image })} />
          <ImageField label="휴대폰의 바닥 (세로 4:5)" image={studio.hero.mobileImage} onChange={(mobileImage) => mobileImage && set('hero', { mobileImage })} />
        </div>
      </AdminSection>

      <HoursSection hours={studio.hours} onChange={(change) => set('hours', change)} />
      <BookingSection booking={studio.booking} onChange={(change) => set('booking', change)} />
      <SeriesSection series={studio.series} onChange={(change) => set('series', change)} />

      <AdminSection title="요금과 취소" description="시간당 요금은 방과 요금에서 정해요. 처음 들어 있는 취소 기준은 견본이니 우리 연습실 기준으로 바꿔 주세요.">
        <TextInput label="요금 안내" value={studio.priceNote} placeholder="부가세를 넣은 값이에요." onChange={(priceNote) => put({ priceNote })} />
        <RowsEditor rows={studio.refunds} noun="취소 기준" blank={() => ({ when: '', back: '' })} onChange={(refunds) => put({ refunds })}>
          {(row, change) => (
            <>
              <TextInput label="취소하는 때" value={row.when} placeholder="그 주의 이용 7일 전까지" onChange={(when) => change({ when })} />
              <TextInput label="돌려주는 돈" value={row.back} placeholder="전액" onChange={(back) => change({ back })} />
            </>
          )}
        </RowsEditor>
      </AdminSection>

      <AdminSection title="예약할 때 묻는 것" description="이름과 전화번호, 하고 싶은 말은 늘 물어요.">
        <RowsEditor rows={questions} noun="질문" blank={() => ({ id: null, label: '', kind: 'choice' as const, options: ['', ''], required: false })} onChange={setQuestions}>
          {(question, change) => (
            <>
              <TextInput label="질문" value={question.label} onChange={(label) => change({ label })} />
              <PickChips label="답하는 방법" options={Object.values(KINDS)} value={KINDS[question.kind]} onChange={(label) => change({ kind: label === KINDS.choice ? 'choice' : 'text' })} />
              {question.kind === 'choice' ? <TextInput label="고를 것" multiline helperText="한 줄에 하나씩 적어 주세요." value={question.options.join('\n')} onChange={(value) => change({ options: value.split('\n') })} /> : null}
              <Label className="flex min-h-11 items-center gap-2.5 self-end text-label"><Checkbox checked={question.required} onCheckedChange={(required) => change({ required: required === true })} /> 꼭 답해야 해요</Label>
            </>
          )}
        </RowsEditor>
      </AdminSection>

      <AdminSection title="연습하는 모습"><Pictures rows={studio.scenes} shape="가로 3:2" noun="장면" blank={studio.location.image} onChange={(scenes) => put({ scenes })} /></AdminSection>
      <AdminSection title="방에 들어 있는 것"><Pictures rows={studio.pieces} shape="정사각형" noun="물건" blank={studio.location.image} onChange={(pieces) => put({ pieces })} /></AdminSection>
      <AdminSection title="방 기준 안내" description="정원, 신발, 소리 기준 아래에 적는 한 줄이에요. 비워 두면 나오지 않아요."><TextInput label="안내" value={studio.roomNote} onChange={(roomNote) => put({ roomNote })} /></AdminSection>
      <AdminSection title="쓰시기 전에"><Guides rows={studio.guides} noun="안내" onChange={(guides) => put({ guides })} /></AdminSection>

      <AdminSection title="오시는 길">
        <TextInput label="주소" value={studio.location.address} onChange={(address) => set('location', { address })} />
        <TextInput label="지도 주소" value={studio.location.mapUrl} placeholder="https://" helperText="네이버나 카카오 지도의 공유 주소를 넣으면 지도 단추가 생겨요." onChange={(mapUrl) => set('location', { mapUrl })} />
        <ImageField label="사진 (가로 3:2)" image={studio.location.image} onChange={(image) => image && set('location', { image })} />
        <Guides rows={studio.location.guides} noun="오는 방법" onChange={(guides) => set('location', { guides })} />
      </AdminSection>

      <AdminSection title="연락처와 사업자 정보">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="전화" value={studio.contact.phone} onChange={(phone) => set('contact', { phone })} />
          <TextInput label="이메일" value={studio.contact.email} onChange={(email) => set('contact', { email })} />
          <TextInput label="대표" value={studio.contact.owner} onChange={(owner) => set('contact', { owner })} />
          <TextInput label="사업자등록번호" value={studio.contact.businessNumber} onChange={(businessNumber) => set('contact', { businessNumber })} />
        </div>
      </AdminSection>

      <div className="sticky bottom-0 z-sticky -mx-5 border-t border-border bg-background px-5 py-4 sm:-mx-8 sm:px-8">
        {error ? <p role="alert" className="mb-3 text-label text-destructive">{error}</p> : null}
        <Button type="submit" disabled={busy} className="h-12 w-full sm:w-48">{busy ? '저장하는 중…' : '저장'}</Button>
      </div>
    </form>
  )
}

function Pictures({ rows, shape, noun, blank, onChange }: { rows: Studio['scenes']; shape: string; noun: string; blank: Studio['scenes'][number]['image']; onChange(rows: Studio['scenes']): void }) {
  return (
    <RowsEditor rows={rows} noun={noun} blank={() => ({ name: '', text: '', image: rows[0]?.image ?? blank })} onChange={onChange}>
      {(row, change) => (
        <>
          <TextInput label="이름" value={row.name} onChange={(name) => change({ name })} />
          <TextInput label="글" value={row.text} onChange={(text) => change({ text })} />
          <ImageField label={`사진 (${shape})`} image={row.image} onChange={(image) => image && change({ image })} />
        </>
      )}
    </RowsEditor>
  )
}

function Guides({ rows, noun, onChange }: { rows: Studio['guides']; noun: string; onChange(rows: Studio['guides']): void }) {
  return (
    <RowsEditor rows={rows} noun={noun} blank={() => ({ title: '', text: '' })} onChange={onChange}>
      {(row, change) => (
        <>
          <TextInput label="제목" value={row.title} onChange={(title) => change({ title })} />
          <TextInput label="내용" multiline value={row.text} onChange={(text) => change({ text })} />
        </>
      )}
    </RowsEditor>
  )
}
