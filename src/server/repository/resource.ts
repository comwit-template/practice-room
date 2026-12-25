import 'server-only'
import { and, asc, between, desc, eq, inArray, or } from 'drizzle-orm'
import type { Rate } from '@/lib/booking'
import { getDb } from '@/server/db'
import { resourceRates, resources } from '@/server/db/schema'
import { uuid } from './id'

const WEEK = ['0', '1', '2', '3', '4', '5', '6']

export type ResourceRow = typeof resources.$inferSelect
export type ResourceInput = Pick<
  ResourceRow,
  'name' | 'unit' | 'active' | 'basePeople' | 'maxPeople' | 'extraPrice' | 'minLength' | 'maxLength' | 'content'
>

export async function findAll(filter: { active?: boolean } = {}): Promise<ResourceRow[]> {
  const db = await getDb()
  return db
    .select()
    .from(resources)
    .where(filter.active === undefined ? undefined : eq(resources.active, filter.active))
    .orderBy(asc(resources.position), asc(resources.id))
}

export async function findById(id: string): Promise<ResourceRow | null> {
  const db = await getDb()
  const [row] = await db.select().from(resources).where(eq(resources.id, id))
  return row ?? null
}

/** 요일의 시간과, days 의 첫날부터 끝날까지 따로 정한 시간 */
export async function findRates(resourceIds: string[], days: string[] = []): Promise<Map<string, Rate[]>> {
  const found = new Map<string, Rate[]>(resourceIds.map((id) => [id, []]))
  if (!resourceIds.length) return found
  const db = await getDb()
  const [from, until] = [days[0], days.at(-1)]
  const rows = await db
    .select()
    .from(resourceRates)
    .where(
      and(
        inArray(resourceRates.resourceId, resourceIds),
        or(inArray(resourceRates.day, WEEK), from && until ? between(resourceRates.day, from, until) : undefined),
      ),
    )
  for (const { resourceId, ...rate } of rows) found.get(resourceId)!.push(rate)
  return found
}

const weekRows = (resourceId: string, rates: Rate[]) => rates.map((rate) => ({ ...rate, resourceId }))

/** 새 자원을 맨 뒤에 넣는다. 같은 견본이 이미 있으면 아무것도 하지 않고 null. */
export async function create(
  input: ResourceInput,
  rates: Rate[],
  seed?: { key: string; slug: string },
): Promise<ResourceRow | null> {
  const db = await getDb()
  const [last] = await db.select({ position: resources.position }).from(resources).orderBy(desc(resources.position)).limit(1)
  if (seed) {
    const [kept] = await db.select({ id: resources.id }).from(resources).where(eq(resources.seedKey, seed.key))
    if (kept) return null
  }
  const id = uuid()
  const now = new Date()
  const row = {
    ...input,
    id,
    slug: seed?.slug ?? id.slice(-12),
    position: (last?.position ?? 0) + 1,
    seedKey: seed?.key ?? null,
    createdAt: now,
    updatedAt: now,
  }
  await db.batch([db.insert(resources).values(row), db.insert(resourceRates).values(weekRows(id, rates))])
  return row
}

export async function update(id: string, input: ResourceInput, rates: Rate[]): Promise<boolean> {
  const db = await getDb()
  if (!(await findById(id))) return false
  await db.batch([
    db.update(resources).set({ ...input, updatedAt: new Date() }).where(eq(resources.id, id)),
    // 여는 시각이 키의 일부라 고쳐 넣지 않고 요일의 줄을 갈아 끼운다. 날짜로 정한 줄은 남긴다.
    db.delete(resourceRates).where(and(eq(resourceRates.resourceId, id), inArray(resourceRates.day, WEEK))),
    db.insert(resourceRates).values(weekRows(id, rates)),
  ])
  return true
}

/** 보이는 순서를 ids 의 차례로 다시 매긴다. */
export async function reorder(ids: string[]): Promise<void> {
  const db = await getDb()
  const [first, ...rest] = ids.map((id, index) =>
    db.update(resources).set({ position: index + 1 }).where(eq(resources.id, id)),
  )
  if (first) await db.batch([first, ...rest])
}
