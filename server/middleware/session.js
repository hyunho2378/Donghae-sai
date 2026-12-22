// 로그인 표시. 서버만 만들 수 있는 서명 쿠키를 쓴다(원리: 미리 프로젝트 api/_guard.js).
// 비밀값이 없으면 누구도 로그인하지 못한다. 설정을 빠뜨렸을 때 열리지 않고 닫힌다
import { createHmac, timingSafeEqual } from 'node:crypto'
export const COOKIE = 'dhs_s'
const TTL = 12 * 3600
const secret = () => process.env.SESSION_SECRET || ''
export const ready = () => secret().length >= 32 && (process.env.DEMO_CODE || '').length >= 8
const mac = (p) => createHmac('sha256', secret()).update(p).digest('base64url')
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }
export const checkCode = (c) => ready() && typeof c === 'string' && same(c, process.env.DEMO_CODE)
export function issue(userId, now = Date.now()) { const p = `${Math.floor(now / 1000) + TTL}.${userId}`; return `${p}.${mac(p)}` }
export function verify(token, now = Date.now()) {
  if (!ready() || typeof token !== 'string') return null
  const m = token.match(/^(\d{10})\.([0-9a-f-]{36})\.([\w-]{43})$/)
  return m && same(m[3], mac(`${m[1]}.${m[2]}`)) && +m[1] * 1000 > now ? m[2] : null
}
export const read = (req) => verify(String(req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1))
export const cookie = (token, age = TTL) => `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`
