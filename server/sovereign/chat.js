import { Router } from 'express'
import { z } from 'zod'
import { answer } from './answer.mjs'
import { LIMITS } from './safety.mjs'
import { status } from './llm.mjs'

const router = Router()
const Body = z.object({
  message: z.string().trim().min(1).max(LIMITS.message),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) })).max(16).default([]),
  scope: z.enum(['', 'mukho']).default('')
})

router.get('/health', (_req, res) => { const s = status(); res.status(s.ready ? 200 : 503).json({ ready: s.ready }) })

router.post('/', async (req, res) => {
  const body = Body.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'bad_request', message: `질문은 1자에서 ${LIMITS.message}자까지 쓸 수 있어요.` })
  const ctl = new AbortController()
  res.on('close', () => ctl.abort()) // 창을 닫거나 중지를 누르면 모델도 멈춘다
  const begun = Date.now()
  let info = {}
  const it = answer(body.data, ctl.signal)
  const write = (e) => {
    if (!res.headersSent) { res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Accel-Buffering', 'no') }
    res.write(JSON.stringify(e) + '\n')
  }
  try {
    let held = null // 첫 글자가 나오기 전에 모델이 죽으면 오류 번호로 알릴 수 있게 잠깐 쥐고 있는다
    for (;;) {
      const { done, value } = await it.next()
      if (done) { info = value || {}; break }
      if (value.type === 'meta') { held = value; continue }
      if (held) { write(held); held = null }
      write(value)
    }
    write({ type: 'done' }); res.end()
  } catch (e) {
    info = { route: 'error', error: e.code || 'internal' }
    if (!res.headersSent && !ctl.signal.aborted) res.status(e.code === 'busy' ? 429 : 503).json({ error: e.code === 'busy' ? 'busy' : 'model_unavailable' })
    else if (!res.writableEnded) { try { write({ type: 'error', error: 'interrupted' }) } catch { /* 이미 끊긴 연결 */ } res.end() }
  } finally {
    // 질문과 답변의 글은 남기지 않는다. 길이와 갈래와 걸러낸 횟수만 남긴다
    console.log(JSON.stringify({ at: 'chat', id: req.id, route: info.route, kind: info.type, ms: Date.now() - begun, q: body.data.message.length, a: info.answer?.length, cards: info.hits?.map((h) => h.id), dropped: info.dropped?.map((d) => d.split(' ')[0]), pii: info.pii?.length || undefined, error: info.error }))
  }
})

export default router
