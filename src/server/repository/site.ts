import 'server-only'
import { eq } from 'drizzle-orm'
import type { Studio } from '@/lib/studio'
import { getDb } from '@/server/db'
import { siteSettings } from '@/server/db/schema'
import { uuid } from './id'

const SLUG = 'studio'

/** 저장된 연습실 정보 JSON. 아직 없으면 null. */
export async function find(): Promise<string | null> {
  const db = await getDb()
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.slug, SLUG))
  return row?.content ?? null
}

export async function save(studio: Studio): Promise<void> {
  const db = await getDb()
  const now = new Date()
  const content = JSON.stringify(studio)
  await db
    .insert(siteSettings)
    .values({ id: uuid(), slug: SLUG, content, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: siteSettings.slug, set: { content, updatedAt: now } })
}
