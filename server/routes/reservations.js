import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { db, schema } from '../db/index.js'
import { eq, desc } from 'drizzle-orm'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// 금액은 서버의 가격표로만 정한다. 화면이 보낸 금액은 받지 않는다
const PRICE = { 'pass-1day': 5000, 'pass-2day': 8000, 'pass-3day': 10000 }
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const Booking = z.object({ packageExternalId: z.enum(Object.keys(PRICE)), checkIn: day, checkOut: day, guests: z.number().int().min(1).max(10).default(1) }).strict().refine((b) => b.checkOut >= b.checkIn)
export const total = (b) => PRICE[b.packageExternalId] * b.guests

router.post('/', requireAuth, async (req, res) => {
  const p = Booking.safeParse(req.body)
  if (!p.success) return res.status(400).json({ error: 'bad_request' })
  const { packageExternalId, checkIn, checkOut, guests } = p.data
  try {
    const passCode = `DHS-${randomBytes(9).toString('base64url')}`
    const inserted = await db.insert(schema.reservations).values({
      userId: req.user.id,
      packageExternalId,
      checkIn, checkOut,
      guests,
      totalPrice: total(p.data),
      status: 'pending',
      passCode
    }).returning()
    res.status(201).json(inserted[0])
  } catch (e) {
    console.error(JSON.stringify({ at: 'db', name: e.name })); res.status(500).json({ error: 'internal' })
  }
})

router.get('/:userId', requireAuth, async (req, res) => {
  const { userId } = req.params
  if (req.user.id !== userId) {
    return res.status(403).json({ error: 'forbidden' })
  }
  try {
    const rows = await db.select().from(schema.reservations)
      .where(eq(schema.reservations.userId, userId))
      .orderBy(desc(schema.reservations.createdAt))
    res.json(rows)
  } catch (e) {
    console.error(JSON.stringify({ at: 'db', name: e.name })); res.status(500).json({ error: 'internal' })
  }
})

export default router
