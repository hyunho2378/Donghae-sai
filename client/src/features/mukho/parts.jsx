import { PICKS, short, hhmm, kakao } from './data'

export const Rows = ({ rows }) => <dl className="gx-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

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
      <Rows rows={[['운영 시간', p.hours.split(',').slice(0, 2).join(',')], ['걷는 시간', walkText], ['도장', got ? `${hhmm(got)} 받음` : p.stamp]]} />
    </div>
    <div className="gx-place__foot">
      <a className="gx-link" href={kakao(p)} target="_blank" rel="noreferrer">카카오맵에서 길찾기</a>
      {onMap && <button type="button" className="gx-mini" onClick={() => onMap(p.id)}>지도에서 보기</button>}
    </div>
  </article>
)
