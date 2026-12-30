import { PICKS, hhmm, kakao } from './data'
import { sourceLabel } from '../../lib/knowledgeLabels'

export const Rows = ({ rows }) => <dl className="gx-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{Array.isArray(v) ? v.join(', ') : v}</dd></div>)}</dl>

export const Bubble = ({ children, me }) => <div className={`gx-b${me ? ' gx-b--me' : ''}`}>{children}</div>

export const Picks = ({ busy, onPick }) => (
  <ol className="gx-opts">
    {PICKS.map((o, i) => <li key={o.id}><button type="button" disabled={busy} onClick={() => onPick(o.id, o.label)}><span>{i + 1}</span>{o.label}</button></li>)}
  </ol>
)

export const Options = ({ title, busy, onPick }) => <Bubble><p>{title}</p><Picks busy={busy} onPick={onPick} /></Bubble>

export const PlaceCard = ({ p, got, walkText, onMap }) => (
  <article className="gx-place">
    <h3>{p.name}</h3>
    <p className="gx-place__sub">{p.find}</p>
    <div className="gx-place__body">
      <img src={p.img} alt={p.name} />
      <Rows rows={[['운영 시간', p.hours.slice(0, 2)], walkText && ['걷는 시간', walkText], p.stamp && ['도장', got ? `${hhmm(got)} 받음` : p.stamp]].filter(Boolean)} />
    </div>
    <div className="gx-place__foot">
      <a className="gx-link" href={kakao(p)} target="_blank" rel="noreferrer">카카오맵에서 길찾기</a>
      {onMap && <button type="button" className="gx-mini" onClick={() => onMap(p.id)}>지도에서 보기</button>}
    </div>
  </article>
)

const bold = (t) => t.split(/(\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith('**') ? <strong key={i}>{x.slice(2, -2)}</strong> : x))

// 답변 글: 문단과 목록만 그린다
export function Prose({ text }) {
  const out = []
  for (const raw of text.split('\n')) {
    const l = raw.trim()
    if (!l) continue
    const m = l.match(/^(-|\d+\.)\s+(.*)/)
    if (m) { const o = out.at(-1), ol = m[1] !== '-'; if (o?.list && o.ol === ol) o.list.push(m[2]); else out.push({ list: [m[2]], ol }) } else out.push(l)
  }
  return <div className="gx-prose">{out.map((b, i) => { if (!b.list) return <p key={i}>{bold(b)}</p>; const T = b.ol ? 'ol' : 'ul'; return <T key={i}>{b.list.map((x, k) => <li key={k}>{bold(x)}</li>)}</T> })}</div>
}

// 답변에 쓴 자료 이름. 누르면 펼친다
export const Sources = ({ m }) => !!m.sources?.length && (
  <details className="gx-from">
    <summary>{m.kind === 'ai' ? 'AI가 읽은 자료' : '답변에 쓴 자료'}</summary>
    {m.sources.map((s, i) => <span key={s}>{i > 0 && ', '}{/^\/(?![/\\])/.test(m.links?.[s] || '') ? <a href={m.links[s]}>{sourceLabel(s)}</a> : sourceLabel(s)}</span>)}
  </details>
)
