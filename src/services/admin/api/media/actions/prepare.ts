'use server'

import { ActionError, createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { studioAction } from '@/server/studio'
import { createPresignedUploadUrl } from '@/server/storage'
import type { AdminMediaAPI } from '../types'

const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

const _prepare: AdminMediaAPI['prepare'] = (contentType) =>
  studioAction(async () => {
    await requireAdmin()
    const extension = EXTENSIONS[contentType]
    if (!extension) throw new ActionError('jpg, png, webp 사진만 올릴 수 있어요.')
    const { url, method, headers, publicUrl } = await createPresignedUploadUrl(
      `file.${extension}`,
      contentType,
      'studio',
    )
    if (!publicUrl) throw new ActionError('사진 저장소가 아직 연결되지 않았어요.')
    return { url, method, headers, publicUrl }
  })

export const prepare = createAction(_prepare)
