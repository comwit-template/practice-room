/**
 * Drizzle ORM Schema
 *
 * This file is loaded by both the app and drizzle-kit. Do not import
 * server-only here; repository modules remain server-only boundaries.
 *
 * 예약 뼈대는 업종을 가리지 않는다. 자원은 방·사람·자리이고, unit 이 night 면 밤으로,
 * time 이면 시각으로 예약한다. 연습실에만 있는 내용은 resources.content 와 site_settings 의 JSON 에 둔다.
 */
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export * from './plugin/auth/admin-schema'

const id = () => text('id').primaryKey()
const timestamps = () => ({
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
})
/** 견본을 옮긴 줄의 이름표. 같은 견본을 두 번 넣지 않는다. */
const seedKey = () => text('seed_key').unique()

/** 연습실 정보와 첫 화면처럼 한 벌만 있는 내용. content 는 `Studio` JSON. */
export const siteSettings = sqliteTable(
  'site_settings',
  { id: id(), slug: text('slug').notNull(), content: text('content').notNull(), ...timestamps() },
  (t) => [uniqueIndex('site_settings_slug_uq').on(t.slug)],
)

/** 예약하는 대상. 연습실은 방, 숙소는 방, 병원은 의사. 지우지 않고 active 로 숨긴다. */
export const resources = sqliteTable(
  'resources',
  {
    id: id(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    unit: text('unit', { enum: ['night', 'time'] }).notNull(),
    position: integer('position').notNull(),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    basePeople: integer('base_people').notNull().default(1),
    maxPeople: integer('max_people').notNull().default(1),
    extraPrice: integer('extra_price').notNull().default(0),
    /** 밤 단위는 최소·최대 숙박일, 시간 단위는 최소·최대 길이(분) */
    minLength: integer('min_length').notNull().default(1),
    maxLength: integer('max_length').notNull().default(1),
    /** 소개, 사진, 잠자리처럼 업종마다 다른 내용 */
    content: text('content').notNull(),
    seedKey: seedKey(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('resources_slug_uq').on(t.slug), index('resources_position_idx').on(t.active, t.position, t.id)],
)

/**
 * 자원별 가격과 운영일. day 가 '0'~'6' 이면 요일, '2026-12-31' 이면 그날만의 값이고 날짜가 먼저다.
 * 한 요일에 여는 시간이 둘이면(오전·오후) opens_at 이 다른 줄을 둘 둔다.
 */
export const resourceRates = sqliteTable(
  'resource_rates',
  {
    resourceId: text('resource_id').notNull().references(() => resources.id),
    day: text('day').notNull(),
    opensAt: integer('opens_at').notNull().default(0),
    closesAt: integer('closes_at').notNull().default(1440),
    open: integer('open', { mode: 'boolean' }).notNull().default(true),
    price: integer('price').notNull(),
  },
  (t) => [primaryKey({ columns: [t.resourceId, t.day, t.opensAt] })],
)

/** 주인이 막은 날(시간). 고른 날마다 한 줄씩 둔다. */
export const resourceBlocks = sqliteTable(
  'resource_blocks',
  {
    id: id(),
    resourceId: text('resource_id').notNull().references(() => resources.id),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    reason: text('reason').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('resource_blocks_start_idx').on(t.resourceId, t.startsAt)],
)

/**
 * 예약. starts_at·ends_at 은 손님이 쓰는 한국 시각이고 밤 단위는 날짜, 시간 단위는 '2026-12-24T10:00'.
 * 찬 칸은 before_minutes 만큼 앞에서 after_minutes 만큼 뒤까지다. 그때의 값을 남겨, 정리 시간을 바꿔도
 * 취소하고 되살릴 때 같은 칸을 비우고 다시 잡는다.
 */
export const bookings = sqliteTable(
  'bookings',
  {
    id: id(),
    code: text('code').notNull(),
    resourceId: text('resource_id').notNull().references(() => resources.id),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    /** 시간 단위에서 앞뒤로 비워 두는 분. 밤 단위는 0 */
    beforeMinutes: integer('before_minutes').notNull().default(0),
    afterMinutes: integer('after_minutes').notNull().default(0),
    people: integer('people').notNull(),
    status: text('status', { enum: ['requested', 'confirmed', 'cancelled', 'done'] }).notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    memo: text('memo').notNull().default(''),
    /** 그때 물은 질문과 답. [{ label, value }] */
    answers: text('answers').notNull().default('[]'),
    /** 그때의 값 내역. [{ label, detail, amount }] */
    lines: text('lines').notNull(),
    total: integer('total').notNull(),
    /** 주인만 보는 메모 */
    note: text('note').notNull().default(''),
    consentedAt: integer('consented_at', { mode: 'timestamp_ms' }).notNull(),
    ...timestamps(),
  },
  (t) => [
    // 한 번에 신청한 여러 주는 예약번호가 같고 날이 다르다.
    uniqueIndex('bookings_code_uq').on(t.code, t.startsAt),
    index('bookings_status_idx').on(t.status, t.startsAt, t.id),
    index('bookings_start_idx').on(t.startsAt, t.id),
    index('bookings_created_idx').on(t.createdAt),
    index('bookings_phone_idx').on(t.phone, t.createdAt),
  ],
)

/**
 * 이미 찬 칸. 예약이나 막은 날이 생길 때 같은 묶음으로 함께 넣는다.
 * (자원, 칸)이 기본 키라서 두 요청이 동시에 들어와도 하나만 저장된다. 이 표가 겹침을 막는 마지막 문이다.
 */
export const resourceSlots = sqliteTable(
  'resource_slots',
  {
    resourceId: text('resource_id').notNull().references(() => resources.id),
    slot: text('slot').notNull(),
    bookingId: text('booking_id').references(() => bookings.id),
    blockId: text('block_id').references(() => resourceBlocks.id),
  },
  (t) => [
    primaryKey({ columns: [t.resourceId, t.slot] }),
    index('resource_slots_booking_idx').on(t.bookingId),
    index('resource_slots_block_idx').on(t.blockId),
  ],
)

/** 예약할 때 더 묻는 것. 도착 시각, 아픈 곳, 운동 경험처럼 업종마다 다르다. */
export const bookingQuestions = sqliteTable('booking_questions', {
  id: id(),
  label: text('label').notNull(),
  kind: text('kind', { enum: ['choice', 'text'] }).notNull(),
  options: text('options').notNull().default('[]'),
  required: integer('required', { mode: 'boolean' }).notNull().default(false),
  position: integer('position').notNull(),
  /** 관리자에서 지운 것. 견본을 다시 옮겨도 되살아나지 않게 줄은 남긴다. */
  deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
  seedKey: seedKey(),
  ...timestamps(),
})
