import { Router } from 'express'
import { db, schema } from '../db/index.js'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { checkCode, issue, cookie } from '../middleware/session.js'

// 시연 코드를 아는 사람만 들어온다. 실제 서비스에서는 이 자리에 본인 확인(메일 링크나 간편 로그인)을 넣는다
const Login = z.object({ email: z.string().email().max(200), code: z.string().max(200) })
const Signup = Login.extend({ name: z.string().trim().max(40).optional(), role: z.enum(['walk2030', 'car2030', 'walk4050', 'car4050']).default('walk2030') })
const open = (schema) => (req, res, next) => {
  const p = schema.safeParse(req.body)
  if (!p.success) return res.status(400).json({ error: 'bad_request' })
  if (!checkCode(p.data.code)) return res.status(401).json({ error: 'unauthorized' })
  req.input = p.data; next()
}

const router = Router()

router.post('/login', open(Login), async (req, res) => {
  try {
    const { email } = req.input

    const rows = await db.select().from(schema.profiles).where(eq(schema.profiles.email, email)).limit(1)
    if (rows.length === 0) {
      return res.status(401).json({ error: 'unauthorized' })
    }
    res.set('Set-Cookie', cookie(issue(rows[0].id))).json({ name: rows[0].name, role: rows[0].role })
  } catch (e) {
    console.error(JSON.stringify({ at: 'db', name: e.name })); res.status(500).json({ error: 'internal' })
  }
})

router.post('/signup', open(Signup), async (req, res) => {
  try {
    const { email, name, role } = req.input

    const existing = await db.select().from(schema.profiles).where(eq(schema.profiles.email, email)).limit(1)
    if (existing.length > 0) {
      return res.status(409).json({ error: 'email already registered' })
    }

    const inserted = await db.insert(schema.profiles).values({
      email,
      name: name || email.split('@')[0],
      role
    }).returning()
    res.status(201).set('Set-Cookie', cookie(issue(inserted[0].id))).json({ name: inserted[0].name, role: inserted[0].role })
  } catch (e) {
    console.error(JSON.stringify({ at: 'db', name: e.name })); res.status(500).json({ error: 'internal' })
  }
})

router.post('/logout', (_req, res) => res.set('Set-Cookie', cookie('', 0)).json({ ok: true }))

export default router
