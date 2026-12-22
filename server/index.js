import 'dotenv/config'
import { randomUUID } from 'crypto'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import sovereignChatRouter from './sovereign/chat.js'

const app = express()
const PORT = process.env.PORT || 3000
const HOST = process.env.HOST || '127.0.0.1'
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5393,http://127.0.0.1:5393,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173').split(',').map((s) => s.trim()).filter(Boolean)
// 숫자 설정이 잘못되면 켜지 않는다. 제한이 풀린 채로 도는 일을 막는다
const num = (k, d) => { const v = process.env[k] === undefined || process.env[k] === '' ? d : Number(process.env[k]); if (!Number.isInteger(v) || v < 0) { console.error(`${k} 값이 숫자가 아닙니다`); process.exit(1) } return v }
// 시연용 기능은 개발 컴퓨터 안에서만 열린다. 이름이 빈칸이거나 오타면 닫힌다
const DEV = process.env.NODE_ENV === 'development' && ['127.0.0.1', '::1', 'localhost'].includes(HOST)

app.disable('x-powered-by')
app.set('trust proxy', num('TRUST_PROXY', 0)) // 앞에 둔 프록시 수. 모르면 0 으로 두어 주소를 속이지 못하게 한다
app.use((req, res, next) => { req.id = randomUUID(); res.setHeader('X-Request-Id', req.id); next() })
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }, crossOriginResourcePolicy: { policy: 'cross-origin' } }))
// 허용한 주소의 화면에서만 부를 수 있다. Origin 이 없는 요청은 서버 점검용이다
app.use((req, res, next) => { const o = req.headers.origin; return o && !ORIGINS.includes(o) ? (console.warn(JSON.stringify({ at: 'origin', id: req.id })), res.status(403).json({ error: 'origin_not_allowed' })) : next() })
app.use(cors({ origin: ORIGINS, methods: ['GET', 'POST'], maxAge: 600 }))

const blocked = (req, res, _next, o) => { console.warn(JSON.stringify({ at: 'limited', id: req.id, path: req.path.slice(0, 40) })); res.status(429).json(o.message) }
const limit = (windowMs, max, extra = {}) => rateLimit({ windowMs, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'too_many_requests' }, handler: blocked, ...extra })
const everyone = { keyGenerator: () => 'all', standardHeaders: false }
// 1명이 답변 줄을 다 차지하지 못하게 동시에 도는 질문 수를 묶는다
const live = new Map()
const perPerson = (req, res, next) => {
  const k = ipKeyGenerator(req.ip || ''), n = live.get(k) || 0
  if (n >= num('CHAT_AT_ONCE', 3)) return res.status(429).json({ error: 'busy' })
  live.set(k, n + 1)
  res.once('close', () => { const m = live.get(k) - 1; m > 0 ? live.set(k, m) : live.delete(k) })
  next()
}
const post = (...fs) => fs.map((f) => (req, res, next) => (req.method === 'POST' ? f(req, res, next) : next()))

app.get('/health', (_req, res) => res.json({ status: 'healthy' }))
app.use('/api', limit(60_000, 120))
// 제한은 라우터와 같은 방식(app.use)으로 건다. 주소 끝에 / 를 더 붙여도 같은 제한에 걸린다. 본문을 읽기 전에 센다
app.use('/api/sovereign/chat', ...post(limit(60_000, num('CHAT_PER_MINUTE', 15)), limit(86_400_000, num('CHAT_PER_DAY', 300)), limit(60_000, num('CHAT_ALL_PER_MINUTE', 120), everyone), limit(86_400_000, num('CHAT_ALL_PER_DAY', 5000), everyone), perPerson))
app.use(express.json({ limit: '80kb', type: 'application/json' }))
app.use('/api/sovereign/chat', sovereignChatRouter)

// 회원, 예약, 관리자 기능은 시연 코드로 들어오는 시연용 기능이다.
// 본인 확인을 붙이기 전에는 실제 서비스에서 켤 수 없다
if (process.env.DEMO_ACCOUNTS === 'on' && DEV) {
  const [auth, reservations, pass, admin] = await Promise.all(['auth', 'reservations', 'pass', 'admin'].map((n) => import(`./routes/${n}.js`)))
  app.use('/api/auth', limit(900_000, 20), auth.default)
  app.use('/api/reservations', reservations.default)
  app.use('/api/pass', pass.default)
  app.use('/api/admin', admin.default)
} else app.use(['/api/auth', '/api/reservations', '/api/pass', '/api/admin'], (_req, res) => res.status(503).json({ error: 'not_open' }))

app.use((_req, res) => res.status(404).json({ error: 'not_found' }))
app.use((err, req, res, _next) => {
  const code = err.status >= 400 && err.status < 500 ? err.status : 500
  if (code === 500) console.error(JSON.stringify({ at: 'error', id: req.id, name: err.name }))
  if (res.headersSent) return res.end()
  res.status(code).json({ error: code === 413 ? 'too_large' : code === 500 ? 'internal' : 'bad_request', id: req.id })
})

const server = app.listen(PORT, HOST, () => console.log(`동해사이 서버 http://${HOST}:${PORT}`))
server.requestTimeout = 15_000
server.headersTimeout = 10_000
server.maxConnections = 200
const bye = () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref() }
process.on('SIGTERM', bye); process.on('SIGINT', bye)
