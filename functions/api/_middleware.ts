import type { Env } from '../env'
import { error } from '../../server/http'

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request } = context
  const admin = /^\/api\/admin(?:\/|$)/.test(new URL(request.url).pathname)
  if (!admin && request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    })
  }

  try {
    const response = await context.next()
    if (!admin) response.headers.set('Access-Control-Allow-Origin', '*')
    return response
  } catch (err) {
    if (err instanceof SyntaxError) return error('请求 JSON 格式错误')
    console.error('API Error:', err)
    return error('Internal Server Error', 500)
  }
}
