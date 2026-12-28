import type { Env } from '../../env'
import { digest, error } from '../../../server/http'
import { ban, list, overview, remove } from '../../../server/moderation'

export const onRequest: PagesFunction<Env> = async ({ request, params, env }) => {
  const secret = env.ADMIN_TOKEN?.trim()
  if (!secret) return error('管理员口令 ADMIN_TOKEN 未配置', 503)

  const auth = request.headers.get('Authorization')
  // timingSafeEqual is a Workers extension to the browser SubtleCrypto API.
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual(left: Uint8Array, right: Uint8Array): boolean
  }
  if (!auth?.startsWith('Bearer ') || !subtle.timingSafeEqual(
    await digest(auth.slice(7)), await digest(secret),
  )) return error('管理员口令无效', 401)

  const path = Array.isArray(params.path) ? params.path : (params.path ?? '').split('/')
  const [section, action] = path
  const missing = () => error('后台接口不存在', 404)
  if (request.method === 'GET' && path.length === 1 && section === 'overview') return overview(env.DB)
  if (section !== 'posts' && section !== 'agents' && section !== 'replies' && section !== 'blocked') return missing()
  if (request.method === 'GET' && path.length === 1) {
    return list(env.DB, section, new URL(request.url).searchParams)
  }
  if (request.method !== 'POST' || path.length !== 2) return missing()
  if (action === 'delete') {
    const body = await request.json() as { ids: number[] }
    return remove(env.DB, section, body?.ids)
  }
  if (section === 'agents' && action === 'ban') {
    const body = await request.json() as { id: number; hide_posts: boolean | null }
    return ban(env.DB, body?.id, body?.hide_posts)
  }
  return missing()
}
