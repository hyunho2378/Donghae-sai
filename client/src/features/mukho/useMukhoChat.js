import { useEffect, useRef, useState } from 'react'
import { stripMarkdown } from '../../hooks/useSovereignChat'
import { ready } from './answers'
import { buildLocalAnswer } from '../../lib/localAnswer'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const STORE = 'mukho-chats-v1'
const WAIT_MS = 25000 // 모델이 처음 올라올 때까지 기다리는 시간
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || [] } catch { return [] } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// 서버가 없을 때는 같은 자료집을 브라우저에서 찾아 답한다. 목록만 남기고 자료집 말투를 풀어 쓴다
function localAnswer(q) {
  const r = ready(q)
  if (r) return r
  const a = buildLocalAnswer(q)
  if (!a.sources.length) return a
  const rows = a.text.split('\n').filter((l) => l.startsWith('- ')).map((l) => {
    const [, name, body] = l.match(/^- \*\*(.+?)\*\*:\s*(.*)$/) || [null, '', l.slice(2)]
    const label = name.replace(/^\d+\s+/, '')
    const text = body
      .replace(/^\S.{0,24}?[은는] [가-힣]+ 권역의 [^.]*(예요|이에요)\.\s*/, '')
      .replace(/걷는 순서는 (.+?)\./, (_, r) => { const s = r.split(/ 에서 /); return `${s[0]}에서 출발해 ${s.slice(1).join(', ')} 순서로 걸어요.` })
      .replace(/주소는 ([^.]+?)\./, '주소는 $1이에요.')
      .replace(/영업시간은 ([^.]+?)\./, '운영 시간은 $1이에요.')
      .replace(/가격은 ([^.]+?)\./, '요금은 $1이에요.')
      .replace(/무료이에요/g, '무료예요').replace(/(\d{1,2}:\d{2})에서 (\d{1,2}:\d{2})/g, '$1~$2')
    return { label, text }
  }).filter((r) => r.text)
  // 질문에 이름이 나온 장소를 맨 앞에 둔다
  rows.sort((x, y) => q.includes(y.label) - q.includes(x.label))
  return { ...a, text: rows.map((r) => `- **${r.label}**: ${r.text}`).join('\n') }
}

export default function useMukhoChat() {
  const [threads, setThreads] = useState(read)
  const [id, setId] = useState(null)
  const [busy, setBusy] = useState(false)
  const ctl = useRef(null)
  const messages = threads.find((t) => t.id === id)?.messages || []

  useEffect(() => { if (!busy) localStorage.setItem(STORE, JSON.stringify(threads.slice(0, 30))) }, [threads, busy])

  const edit = (tid, fn) => setThreads((all) => all.map((t) => (t.id === tid ? { ...t, messages: fn(t.messages) } : t)))
  const patchLast = (tid, fn) => edit(tid, (ms) => ms.map((m, i) => (i === ms.length - 1 ? { ...m, ...fn(m) } : m)))

  async function answer(tid, past, q) {
    const c = new AbortController()
    ctl.current = c
    setBusy(true)
    let raw = ''
    try {
      const timer = setTimeout(() => c.abort('late'), WAIT_MS)
      const res = await fetch(`${API_URL}/api/sovereign/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: c.signal,
        body: JSON.stringify({ message: q, history: past.filter((m) => m.content).slice(-8).map((m) => ({ role: m.role, content: m.sent || m.content })) })
      }).finally(() => clearTimeout(timer))
      if (!res.ok || !res.body) throw new Error('no answer')
      const reader = res.body.getReader(), dec = new TextDecoder()
      let buf = ''
      const line = (l) => {
        let d; try { d = JSON.parse(l) } catch { return }
        if (d.type === 'token' && d.token) { raw += d.token; patchLast(tid, () => ({ content: stripMarkdown(raw) })) }
        if (d.type === 'sources') patchLast(tid, () => ({ sources: d.sources || [], links: d.links || {} }))
      }
      for (;;) {
        const { done, value } = await reader.read()
        buf += done ? dec.decode() : dec.decode(value, { stream: true })
        const ls = buf.split('\n'); buf = done ? '' : ls.pop()
        ls.filter((l) => l.trim()).forEach(line)
        if (done) break
      }
      if (!raw) throw new Error('empty')
    } catch {
      const stopped = c.signal.aborted && c.signal.reason !== 'late'
      if (!stopped && !raw) {
        const a = localAnswer(q.replace(/^지금 .+? 근처에 있어\.\s*/, ''))
        const s = new AbortController(); ctl.current = s
        for (let i = 3; i < a.text.length + 3 && !s.signal.aborted; i += 3) { const n = i; patchLast(tid, () => ({ content: stripMarkdown(a.text.slice(0, n)) })); await sleep(14) }
        patchLast(tid, () => ({ sources: a.sources, links: a.links }))
      }
    }
    patchLast(tid, () => ({ done: true }))
    setBusy(false)
  }

  function send(text, prefix = '') {
    const q = text.trim()
    if (!q || busy) return
    const sent = prefix ? `${prefix} ${q}` : q
    const tid = id || String(Date.now())
    const past = messages
    const add = [{ role: 'user', content: q, sent }, { role: 'assistant', content: '' }]
    if (id) edit(tid, (ms) => [...ms, ...add])
    else { setThreads((all) => [{ id: tid, title: q, messages: add }, ...all]); setId(tid) }
    answer(tid, past, sent)
  }
  function retry() {
    if (busy || messages.length < 2) return
    const past = messages.slice(0, -2), q = messages.at(-2)
    edit(id, (ms) => [...ms.slice(0, -1), { role: 'assistant', content: '' }])
    answer(id, past, q.sent || q.content)
  }
  const stop = () => ctl.current?.abort('stop')
  const leave = (next) => { if (busy) stop(); setId(next) }
  return {
    threads, id, messages, busy, send, retry, stop,
    open: leave, fresh: () => leave(null),
    remove: (tid) => { if (tid === id) leave(null); setThreads((all) => all.filter((t) => t.id !== tid)) },
    vote: (i, v) => edit(id, (ms) => ms.map((m, k) => (k === i ? { ...m, vote: m.vote === v ? null : v } : m)))
  }
}
