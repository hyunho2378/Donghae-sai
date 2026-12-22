// 모델 연결. Ollama 와 OpenAI 호환 서버(llama.cpp, vLLM)를 같은 모양으로 부른다. 환경 변수만 바꾸면 기관 서버로 옮길 수 있다
import { LIMITS } from './safety.mjs'

const KIND = process.env.LLM_KIND || 'ollama'
const URL_ = (process.env.LLM_URL || (KIND === 'ollama' ? 'http://127.0.0.1:11434' : 'http://127.0.0.1:8080')).replace(/\/$/, '')
export const MODEL = process.env.LLM_MODEL || 'gemma4:e4b'
const KEY = process.env.LLM_API_KEY
const FIRST_MS = +(process.env.LLM_FIRST_TOKEN_MS || 20000)
const TOTAL_MS = +(process.env.LLM_TOTAL_MS || 60000)
const PARALLEL = +(process.env.LLM_PARALLEL || 2)
const QUEUE = +(process.env.LLM_QUEUE || 8)

export class LLMError extends Error { constructor(code) { super(code); this.code = code } }

// 한 번에 도는 답변 수와 기다리는 줄의 길이를 막는다. 줄이 차면 바로 돌려보낸다
let running = 0
const waiting = []
function acquire(signal) {
  if (running < PARALLEL) { running++; return Promise.resolve() }
  if (waiting.length >= QUEUE) return Promise.reject(new LLMError('busy'))
  return new Promise((ok, no) => {
    const job = { ok }
    waiting.push(job)
    signal.addEventListener('abort', () => { const i = waiting.indexOf(job); if (i >= 0) { waiting.splice(i, 1); no(new LLMError('aborted')) } }, { once: true })
  })
}
const release = () => { const n = waiting.shift(); if (n) n.ok(); else running-- }

// 모델이 연달아 실패하면 30초 동안 부르지 않는다. 그동안 화면은 바로 준비된 답변을 쓴다
let fails = 0, openUntil = 0
export const status = () => ({ model: MODEL, running, waiting: waiting.length, ready: Date.now() >= openUntil })

const body = (messages) => JSON.stringify(KIND === 'ollama'
  ? { model: MODEL, messages, stream: true, think: false, keep_alive: '30m', options: { temperature: 0.2, top_p: 0.9, repeat_penalty: 1.05, num_ctx: 8192, num_predict: LIMITS.answerTokens } }
  : { model: MODEL, messages, stream: true, temperature: 0.2, top_p: 0.9, max_tokens: LIMITS.answerTokens, chat_template_kwargs: { enable_thinking: false } })
const read = (line) => {
  if (KIND === 'ollama') { const d = JSON.parse(line); if (d.error) throw new LLMError('model'); return d.message?.content || '' }
  if (!line.startsWith('data:') || /\[DONE\]/.test(line)) return ''
  return JSON.parse(line.slice(5)).choices?.[0]?.delta?.content || ''
}

export async function* stream(messages, signal) {
  if (Date.now() < openUntil) throw new LLMError('cooling')
  const ctl = new AbortController()
  const stop = () => ctl.abort()
  signal.addEventListener('abort', stop, { once: true })
  await acquire(signal)
  let first = setTimeout(stop, FIRST_MS)
  const total = setTimeout(stop, TOTAL_MS)
  let got = false
  try {
    const res = await fetch(URL_ + (KIND === 'ollama' ? '/api/chat' : '/v1/chat/completions'), { method: 'POST', redirect: 'error', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...(KEY ? { Authorization: `Bearer ${KEY}` } : {}) }, body: body(messages) })
    if (!res.ok || !res.body) throw new LLMError('model')
    const dec = new TextDecoder()
    let buf = ''
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true })
      const lines = buf.split('\n'); buf = lines.pop()
      for (const l of lines) {
        if (!l.trim()) continue
        let t; try { t = read(l.trim()) } catch (e) { if (e instanceof LLMError) throw e; continue }
        if (t) { if (!got) { got = true; clearTimeout(first) } yield t }
      }
    }
    if (buf.trim()) { try { const t = read(buf.trim()); if (t) yield t } catch { /* 잘린 마지막 줄 */ } }
    fails = 0
  } catch (e) {
    if (signal.aborted) throw new LLMError('aborted')
    if (++fails >= 3) { openUntil = Date.now() + 30000; fails = 0 }
    throw e instanceof LLMError ? e : new LLMError(ctl.signal.aborted ? 'timeout' : 'model')
  } finally {
    clearTimeout(first); clearTimeout(total); signal.removeEventListener('abort', stop); ctl.abort(); release()
  }
}
