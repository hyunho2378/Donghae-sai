import { useEffect, useRef, useState } from 'react'
import { API_URL } from '../../lib/apiUrl'
import { maskPII } from '@sai/safety.mjs'
import { stripMarkdown } from '../../hooks/useSovereignChat'
import { buildLocalAnswer, instant } from '../../lib/localAnswer'

const STORE = 'mukho-chats-v1'
const WAIT_MS = 25000 // 모델이 처음 올라올 때까지 기다리는 시간
const KEEP = 30 * 86400000 // 대화는 이 기기에 30일만 둔다
const read = () => { try { return (JSON.parse(localStorage.getItem(STORE)) || []).filter((t) => +t.id > Date.now() - KEEP) } catch { return [] } }
// 기기에 남길 때도 개인정보는 가리고, 어디에 있었는지는 남기지 않는다
const safe = (t) => ({ ...t, title: maskPII(t.title).text, messages: t.messages.map(({ sent, ...m }) => ({ ...m, content: m.role === 'user' ? maskPII(m.content).text : m.content })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export default function useMukhoChat() {
  const [threads, setThreads] = useState(read)
  const [id, setId] = useState(null)
  const [busy, setBusy] = useState(false)
  const ctl = useRef(null)
  const messages = threads.find((t) => t.id === id)?.messages || []

  useEffect(() => { if (!busy) try { localStorage.setItem(STORE, JSON.stringify(threads.slice(0, 30).map(safe))) } catch { /* 저장 공간이 없으면 이번 화면에서만 쓴다 */ } }, [threads, busy])

  const edit = (tid, fn) => setThreads((all) => all.map((t) => (t.id === tid ? { ...t, messages: fn(t.messages) } : t)))
  const patchLast = (tid, fn) => edit(tid, (ms) => ms.map((m, i) => (i === ms.length - 1 ? { ...m, ...fn(m) } : m)))

  async function answer(tid, past, q) {
    const c = new AbortController()
    ctl.current = c
    setBusy(true)
    let raw = ''
    const history = past.filter((m) => m.content).slice(-8).map((m) => ({ role: m.role, content: m.sent || m.content }))
    // 글자가 흐르듯 보여 준다. 움직임을 줄인 기기에서는 한꺼번에 보여 준다
    const show = async (a) => {
      const step = matchMedia('(prefers-reduced-motion: reduce)').matches ? a.text.length : 4
      for (let i = step; i < a.text.length + step && !ctl.current.signal.aborted; i += step) { const n = i; patchLast(tid, () => ({ content: stripMarkdown(a.text.slice(0, n)) })); await sleep(12) }
      patchLast(tid, () => ({ sources: a.sources, links: a.links, kind: 'data', route: a.route }))
    }
    const now = instant(q, history, 'mukho')
    if (now) { await show(now); patchLast(tid, () => ({ done: true })); setBusy(false); return }
    let cut = false
    try {
      if (!API_URL) throw new Error('no server')
      const timer = setTimeout(() => c.abort('late'), WAIT_MS)
      const res = await fetch(`${API_URL}/api/sovereign/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: c.signal,
        body: JSON.stringify({ message: maskPII(q).text, history: history.map((m) => ({ ...m, content: maskPII(m.content).text.slice(0, 3000) })), scope: 'mukho' })
      }).finally(() => clearTimeout(timer))
      if (!res.ok || !res.body) throw new Error('no answer')
      const reader = res.body.getReader(), dec = new TextDecoder()
      let buf = ''
      const line = (l) => {
        let d; try { d = JSON.parse(l) } catch { return }
        if (d.type === 'token' && d.token) { raw += d.token; patchLast(tid, () => ({ content: stripMarkdown(raw) })) }
        if (d.type === 'error') cut = true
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
      patchLast(tid, () => ({ kind: 'ai', cut }))
    } catch {
      if (raw) patchLast(tid, () => ({ cut: !c.signal.aborted }))
      const stopped = c.signal.aborted && c.signal.reason !== 'late'
      if (!stopped && !raw) { ctl.current = new AbortController(); await show(buildLocalAnswer(q, history, 'mukho')) }
    }
    patchLast(tid, () => ({ done: true }))
    setBusy(false)
  }

  // sent 는 화면에 보이는 말과 엔진에 묻는 말이 다를 때 쓴다
  function send(text, prefix = '', ask = '') {
    const q = text.trim()
    if (!q || busy) return
    const sent = ask || (prefix ? `${prefix} ${q}` : q)
    const tid = id || String(Date.now())
    const past = ask ? [] : messages // 번호로 고른 질문은 앞 대화와 섞지 않는다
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
    clear: () => { leave(null); setThreads([]) },
    remove: (tid) => { if (tid === id) leave(null); setThreads((all) => all.filter((t) => t.id !== tid)) },
    vote: (i, v) => edit(id, (ms) => ms.map((m, k) => (k === i ? { ...m, vote: m.vote === v ? null : v } : m)))
  }
}
