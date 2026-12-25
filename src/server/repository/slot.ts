import 'server-only'
import { and, eq, gte, inArray, lt } from 'drizzle-orm'
import { slotsOf, type BookingUnit } from '@/lib/booking'
import { getDb } from '@/server/db'
import { bookings, resourceBlocks, resourceSlots } from '@/server/db/schema'
import { uuid } from './id'

/** 자원들의 찬 칸. 누가 찼는지도 함께 주므로 손님 화면에는 그대로 내보내지 않는다. */
export async function findTaken(resourceIds: string[], from: string, to: string) {
  if (!resourceIds.length) return []
  const db = await getDb()
  return db
    .select({
      resourceId: resourceSlots.resourceId,
      slot: resourceSlots.slot,
      bookingId: resourceSlots.bookingId,
      blockId: resourceSlots.blockId,
      reason: resourceBlocks.reason,
      booking: { name: bookings.name, status: bookings.status, startsAt: bookings.startsAt, endsAt: bookings.endsAt, people: bookings.people },
    })
    .from(resourceSlots)
    .leftJoin(bookings, eq(bookings.id, resourceSlots.bookingId))
    .leftJoin(resourceBlocks, eq(resourceBlocks.id, resourceSlots.blockId))
    .where(and(inArray(resourceSlots.resourceId, resourceIds), gte(resourceSlots.slot, from), lt(resourceSlots.slot, to)))
}

/**
 * 막은 날을 넣는다. 구간마다 한 줄과 그 칸을 같은 묶음으로 저장한다.
 * 이미 예약되거나 막힌 칸이 하나라도 있으면 아무것도 저장하지 않고 false.
 */
export async function block(
  resourceId: string,
  unit: BookingUnit,
  ranges: { startsAt: string; endsAt: string }[],
  reason: string,
): Promise<boolean> {
  const db = await getDb()
  const createdAt = new Date()
  const blocks = ranges.map((range) => ({ ...range, id: uuid(), resourceId, reason, createdAt }))
  const slots = blocks.flatMap(({ id, startsAt, endsAt }) =>
    slotsOf(unit, startsAt, endsAt).map((slot) => ({ resourceId, slot, blockId: id })),
  )
  try {
    // 여러 날을 하루 종일 막으면 칸이 수천 개라 SQL 변수 한도를 넘지 않게 나눈다. 그래도 한 묶음이라 함께 되돌린다.
    const rows = Array.from({ length: Math.ceil(slots.length / 500) }, (_, index) =>
      db.insert(resourceSlots).values(slots.slice(index * 500, (index + 1) * 500)),
    )
    await db.batch([db.insert(resourceBlocks).values(blocks), ...rows])
    return true
  } catch (error) {
    if (await isTaken(resourceId, slots.map(({ slot }) => slot))) return false
    throw error
  }
}

/** 막은 시간을 연다. 예약된 칸은 건드리지 않는다. */
export async function unblock(ids: string[]): Promise<void> {
  const db = await getDb()
  await db.batch([
    db.delete(resourceSlots).where(inArray(resourceSlots.blockId, ids)),
    db.delete(resourceBlocks).where(inArray(resourceBlocks.id, ids)),
  ])
}

/** 저장이 막힌 까닭이 겹침인지 본다. 드라이버마다 오류 모양이 달라 표를 직접 확인한다. */
export async function isTaken(resourceId: string, slots: string[]): Promise<boolean> {
  const db = await getDb()
  const found = await db
    .select({ slot: resourceSlots.slot })
    .from(resourceSlots)
    .where(and(eq(resourceSlots.resourceId, resourceId), inArray(resourceSlots.slot, slots)))
    .limit(1)
  return found.length > 0
}
