import { useEffect, useRef, useState } from 'react'
import { sourceLabel } from '../../lib/knowledgeLabels'
import { FOLLOW, placesIn, short } from './data'
import { Copy, Check, Good, Bad, Retry, Chevron } from './icons'

const bold = (t) => t.split(/(\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith('**') ? <strong key={i}>{x.slice(2, -2)}</strong> : x))

// 문단과 목록만 그린다
function Prose({ text }) {
  const out = []
  for (const raw of text.split('\n')) {
    const l = raw.trim()
    if (!l) continue
    const m = l.match(/^(-|\d+\.)\s+(.*)/)
    if (m) { const o = out.at(-1), ol = m[1] !== '-'; if (o?.list && o.ol === ol) o.list.push(m[2]); else out.push({ list: [m[2]], ol }) } else out.push(l)
  }
  return <div className="gx-prose">{out.map((b, i) => { if (!b.list) return <p key={i}>{bold(b)}</p>; const T = b.ol ? 'ol' : 'ul'; return <T key={i}>{b.list.map((x, k) => <li key={k}>{bold(x)}</li>)}</T> })}</div>
}

function Answer({ m, q, last, busy, places, fromHere, onPlace, onVote, onRetry, onSend, asked }) {
  const [copied, setCopied] = useState(false)
  const [src, setSrc] = useState(false)
  const found = m.done ? placesIn(m.content, places) : []
  if (!m.content && !m.done) return <div className="gx-wait" role="status"><span>동해 자료를 찾는 중</span></div>
  const copy = async () => { try { await navigator.clipboard.writeText(m.content.replace(/\*\*/g, '')); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch {} }
  const more = [...found.map((p) => FOLLOW[p.id]), ...FOLLOW.any].filter((x) => x && !asked.includes(x)).slice(0, 3)
  return (
    <article className="gx-ans">
      {m.content ? <Prose text={m.content} /> : <p className="gx-halt">답변을 중지했어요.</p>}
      {m.cut && <p className="gx-halt">답변이 중간에 끊겼어요. 다시 답변을 눌러 주세요.</p>}
      {!!found.length && (
        <ul className="gx-cards">
          {found.map((p) => <li key={p.id}><button type="button" onClick={() => onPlace(p)}><img src={p.img} alt="" /><span><b>{short(p.name)}</b><small>{p.hours[0]}</small><small>걸어서 {fromHere(p)}</small></span></button></li>)}
        </ul>
      )}
      {m.done && (
        <div className="gx-acts">
          <button type="button" className="gx-ib" aria-label={copied ? '복사됨' : '복사'} onClick={copy}>{copied ? <Check /> : <Copy />}</button>
          <button type="button" className="gx-ib" aria-label="좋은 답변" aria-pressed={m.vote === 1} onClick={() => onVote(1)}><Good on={m.vote === 1} /></button>
          <button type="button" className="gx-ib" aria-label="별로인 답변" aria-pressed={m.vote === -1} onClick={() => onVote(-1)}><Bad on={m.vote === -1} /></button>
          {last && <button type="button" className="gx-ib" aria-label="다시 답변" disabled={busy} onClick={onRetry}><Retry /></button>}
          {!!m.sources?.length && <button type="button" className="gx-src" aria-expanded={src} onClick={() => setSrc(!src)}>출처 {m.sources.length}</button>}
        </div>
      )}
      {src && <><p className="gx-how">{m.kind === 'ai' ? 'AI가 아래 자료를 읽고 쓴 답변' : '아래 자료의 값을 그대로 옮긴 답변'}</p><ul className="gx-srcs">{m.sources.map((s) => <li key={s}>{/^\/(?![/\\])/.test(m.links?.[s] || '') ? <a href={m.links[s]}>{sourceLabel(s)}</a> : sourceLabel(s)}</li>)}</ul></>}
      {last && m.done && !!more.length && <ul className="gx-more">{more.map((t) => <li key={t}><button type="button" disabled={busy} onClick={() => onSend(t)}><span>{t}</span><Chevron /></button></li>)}</ul>}
    </article>
  )
}

export default function Conversation({ chat, onSend, ...rest }) {
  const { messages, busy } = chat
  const end = useRef(null), stick = useRef(true)
  useEffect(() => {
    let y = scrollY
    const f = () => {
      if (innerHeight + scrollY > document.documentElement.scrollHeight - 160) stick.current = true
      else if (scrollY < y - 4) stick.current = false
      y = scrollY
    }
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  // 새 질문을 보내면 맨 아래로, 답이 흐르는 동안은 사용자가 위로 올리지 않았을 때만 따라간다
  useEffect(() => { stick.current = true; end.current?.scrollIntoView({ block: 'end' }) }, [messages.length, chat.id])
  useEffect(() => { if (stick.current) end.current?.scrollIntoView({ block: 'end' }) }, [messages, busy])
  const asked = messages.filter((m) => m.role === 'user').map((m) => m.content)
  return (
    <section className="gx-talk" aria-live="polite" aria-busy={busy}>
      {messages.map((m, i) => (m.role === 'user'
        ? <p key={i} className="gx-ask">{m.content}</p>
        : <Answer key={i} m={m} last={i === messages.length - 1} busy={busy} asked={asked} onSend={onSend} onRetry={chat.retry} onVote={(v) => chat.vote(i, v)} {...rest} />))}
      <div ref={end} className="gx-end" />
    </section>
  )
}
