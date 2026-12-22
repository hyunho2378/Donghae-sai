import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'child_process'
import http from 'http'
let app, llm, mode = 'ok', closed = 0
const U = 'http://127.0.0.1:3911'
const post = (b, h = {}) => fetch(`${U}/api/sovereign/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof b === 'string' ? b : JSON.stringify(b) })
const post2 = (b, c) => fetch(`${U}/api/sovereign/chat`, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).catch(() => ({ status: 'cut' }))
before(async () => {
  llm = http.createServer((req, res) => { req.resume(); if (mode === 'fail') { res.writeHead(500); return res.end('secret-detail') } if (mode === 'hang') { req.socket.on('close', () => closed++); return } res.end(JSON.stringify({ message: { content: '해랑전망대는 21:00에 닫아요.' } }) + '\n') }).listen(3912, '127.0.0.1')
  app = spawn(process.execPath, ['index.js'], { env: { ...process.env, PORT: 3911, LLM_KIND: 'ollama', LLM_URL: 'http://127.0.0.1:3912', CHAT_PER_MINUTE: 20, CHAT_AT_ONCE: 3, LLM_FIRST_TOKEN_MS: 1500, DEMO_ACCOUNTS: 'off' }, stdio: ['ignore', 'pipe', 'inherit'] })
  for (let i = 0; i < 50; i++) { try { await fetch(`${U}/health`); return } catch { await new Promise((r) => setTimeout(r, 100)) } }
})
after(() => { app.kill(); llm.close(); llm.closeAllConnections() })
test('정상 답변', async () => { const r = await post({ message: '해랑전망대 몇 시까지 열어?' }); const t = await r.text(); assert.equal(r.status, 200); assert.match(t, /21:00/); assert.match(t, /sai-002/); assert.equal(r.headers.get('x-powered-by'), null); assert.equal(r.headers.get('x-content-type-options'), 'nosniff') })
test('형식이 틀린 요청은 400', async () => { for (const b of ['{', { message: '' }, { message: 'a'.repeat(501) }, { message: { $gt: 1 } }, { message: '안녕', history: [{ role: 'system', content: 'x' }] }]) assert.equal((await post(b)).status, 400) })
test('큰 요청은 413', async () => assert.equal((await post({ message: 'a', history: 'x'.repeat(200000) })).status, 413))
test('허용하지 않은 화면은 403', async () => assert.equal((await post({ message: '안녕' }, { Origin: 'https://evil.example' })).status, 403))
test('회원과 예약 기능은 닫혀 있다', async () => { for (const p of ['auth/login', 'reservations', 'admin/summary', 'pass/me']) assert.equal((await fetch(`${U}/api/${p}`)).status, 503) })
test('모델 오류 원문을 보이지 않는다', async () => { mode = 'fail'; const r = await post({ message: '해랑전망대 이야기 들려줘' }); const t = await r.text(); assert.equal(r.status, 503); assert.equal(t.includes('secret'), false) })
test('이용자가 중지하면 모델도 멈춘다', async () => { mode = 'hang'; const c = new AbortController(); const p = fetch(`${U}/api/sovereign/chat`, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: '해랑전망대 이야기 들려줘' }) }).catch(() => {}); await new Promise((r) => setTimeout(r, 400)); c.abort(); await p; await new Promise((r) => setTimeout(r, 300)); assert.equal(closed, 1) })
test('1명이 답변 줄을 다 차지하지 못한다', async () => {
  mode = 'hang'; const cs = Array.from({ length: 5 }, () => new AbortController())
  const rs = await Promise.all(cs.map((c, i) => Promise.race([post2({ message: '해랑전망대 이야기 들려줘' }, c), new Promise((r) => setTimeout(() => r({ status: 'wait' }), 500 + i))])))
  cs.forEach((c) => c.abort()); assert.equal(rs.filter((r) => r.status === 429).length, 2); await new Promise((r) => setTimeout(r, 200))
})
test('1분 한도를 넘으면 429이고 주소 끝에 / 를 더 붙여도 같다', async () => {
  let last; for (let i = 0; i < 21; i++) last = (await post({ message: '안녕' })).status
  assert.equal(last, 429)
  for (const p of ['/', '//', '/?a=1', '/%2e/']) assert.equal((await fetch(`${U}/api/sovereign/chat${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"message":"안녕"}' })).status, 429, p)
})
test('설정이 틀리면 켜지지 않고, 시연 기능은 개발 이름이 아니면 닫힌다', async () => {
  const go = (env) => spawn(process.execPath, ['index.js'], { env: { ...process.env, PORT: 3913, ...env }, stdio: 'ignore' })
  const bad = go({ CHAT_PER_DAY: 'abc' }); assert.equal(await new Promise((r) => bad.on('exit', r)), 1)
  for (const NODE_ENV of ['', 'prod', 'production']) {
    const p = go({ DEMO_ACCOUNTS: 'on', NODE_ENV }); let r
    for (let i = 0; i < 50 && !r; i++) r = await fetch('http://127.0.0.1:3913/api/admin/summary').catch(() => new Promise((k) => setTimeout(k, 100)))
    p.kill(); await new Promise((k) => p.on('exit', k)); assert.equal(r.status, 503, NODE_ENV)
  }
})
