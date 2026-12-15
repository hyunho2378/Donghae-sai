import './tokens.css'

export function TopBar({ title, mode, sub }) {
  return (
    <header className="lm-top">
      <img src="/images/character/galmae-main.png" alt="" width="28" height="28" style={{ width: 28, height: 28, objectFit: 'contain' }} />
      <h1>{title}</h1>
      {mode && <span className="lm-mode">{mode}</span>}
      {sub && <span className="lm-top__sub" aria-label="받은 도장">{sub}</span>}
    </header>
  )
}

export function TabBar({ items, current, onChange }) {
  return (
    <nav className="lm-tabs" aria-label="묵호 도장 여행 메뉴">
      {items.map(({ id, label, Icon, dot }) => (
        <button key={id} type="button" className="lm-tab" aria-current={current === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <Icon size={22} strokeWidth={2.4} aria-hidden="true" />
          {label}
          {dot && <span className="lm-dot" aria-label="새 소식" />}
        </button>
      ))}
    </nav>
  )
}

export function Button({ variant = 'primary', children, ...rest }) {
  return <button type="button" className={`lm-btn lm-btn--${variant}`} {...rest}>{children}</button>
}

export function GullBubble({ children, img = '/images/character/galmae-main.png', night = false }) {
  return (
    <div className={`lm-gull${night ? ' lm-gull--night' : ''}`} role="status">
      <img src={img} alt="묵호갈매" />
      <p>{children}</p>
    </div>
  )
}

export function ProgressRing({ value, total, label }) {
  const r = 26, c = 2 * Math.PI * r, p = total ? value / total : 0
  return (
    <div className="lm-progress">
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#FFC61A" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset 320ms' }} />
      </svg>
      <div><b>{value} / {total}</b><span>{label}</span></div>
    </div>
  )
}

export function StampSlot({ name, on, img, onClick, time }) {
  return (
    <button type="button" className={`lm-slot${on ? ' lm-slot--on' : ''}`} aria-pressed={on} aria-label={`${name} 도장${on ? ' 받음' : ''}`} onClick={onClick}>
      {on ? <img src={img} alt="" /> : <span className="lm-slot__name">{name}</span>}
      {on && <small><span>{name}</span>{time && <span>{time}</span>}</small>}
    </button>
  )
}

export function PlaceCard({ img, title, desc, on, badge, onClick }) {
  return (
    <button type="button" className={`lm-place${on ? ' lm-place--on' : ''}`} onClick={onClick} aria-pressed={on}>
      <img src={img} alt="" />
      <span style={{ minWidth: 0 }}><h3>{title}</h3><p>{desc}</p></span>
      <span className={`lm-badge${on ? ' lm-badge--on' : ''}`}>{badge}</span>
    </button>
  )
}

export function Sheet({ open, onClose, children, label }) {
  if (!open) return null
  return (
    <div className="lm-scrim" onClick={onClose}>
      <div className="lm-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}

export function RewardCard({ img, title, code, rows, locked }) {
  return (
    <article className={`lm-reward${locked ? ' lm-reward--locked' : ''}`}>
      <img src={img} alt={title} />
      <div className="lm-reward__body">
        <h2 className="lm-h2">{title}</h2>
        {code && <div className="lm-reward__code" aria-label="수령 코드">{code}</div>}
        <dl style={{ margin: 0, display: 'grid', gap: 8 }}>
          {rows.map(([k, v]) => <div className="lm-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </article>
  )
}

export function SurveyQuestion({ no, q, value, onChange }) {
  const scale = q.type === 'scale'
  const opts = scale ? ['1', '2', '3', '4', '5'] : q.options
  return (
    <div className="lm-q">
      <fieldset>
        <legend>{no}. {q.text}</legend>
        {scale && <div className="lm-scale-ends"><span>전혀 아님</span><span>매우 그렇다</span></div>}
        <div className={`lm-opts ${scale ? 'lm-opts--scale' : 'lm-opts--choice'}`}>
          {opts.map((o) => (
            <button key={o} type="button" className="lm-opt" aria-pressed={value === o} onClick={() => onChange(o)}>{o}</button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

// 묵호 패스 카드. 바다 파랑 면에 등대 빨강 띠, 묵호갈매 원화
export function PassCard({ no = '2405 0601 0001', compact = false }) {
  return (
    <div className={'lm-pass' + (compact ? ' lm-pass--compact' : '')} role="img" aria-label="동해사이 묵호 패스 카드">
      <div className="lm-pass__head">
        <span>동해사이</span>
        <span>묵호 패스</span>
      </div>
      <b className="lm-pass__title">MUKHO PASS</b>
      <img src="/images/character/galmae-main.png" alt="" className="lm-pass__gull" />
      <div className="lm-pass__foot">
        <span>STAY</span><span>EAT</span><span>PLAY</span><span>SEE</span>
      </div>
      <small className="lm-pass__no">{no}</small>
    </div>
  )
}

// 진행과 도장판을 합친 패스 카드. 보상이 열리면 카드 안에 보상 받기 버튼
export function StampCard({ count, total, goal, open, sent, onReward, children }) {
  return (
    <section className="lm-scard" aria-label="묵호 도장 패스">
      <div className="lm-scard__head">
        <div><span>묵호 도장 패스</span><b>{count} / {total}</b></div>
        <img src="/images/character/galmae-main.png" alt="" />
      </div>
      <div className="lm-scard__bar" aria-hidden="true"><i style={{ width: `${total ? (count / total) * 100 : 0}%` }} /><em style={{ left: `${(goal / total) * 100}%` }} /></div>
      <div className="lm-board">{children}</div>
      {open
        ? <button type="button" className="lm-btn lm-btn--accent lm-scard__cta" onClick={onReward}>{sent ? '보상 코드 보기' : '보상 받기'}</button>
        : <p className="lm-scard__note">도장 {goal}개부터 묵호갈매 스티커를 받아요</p>}
    </section>
  )
}

// 엄지가 닿는 아래쪽 다음 장소 카드
export function NextCard({ img, name, time, from, color, href, onStamp }) {
  return (
    <section className="lm-next" style={{ '--c': color }} aria-label="다음 장소">
      <img src={img} alt="" />
      <div className="lm-next__txt"><span>다음 장소</span><h2>{name}</h2><p>{from}에서 {time}</p></div>
      <div className="lm-next__act">
        <a className="lm-btn lm-btn--primary" href={href} target="_blank" rel="noreferrer">길찾기</a>
        <button type="button" className="lm-btn lm-btn--ghost" onClick={onStamp}>도장 받기</button>
      </div>
    </section>
  )
}

export function NightCard({ time, title, desc, img, dark }) {
  return (
    <article className={`lm-ncard lm-ncard--${dark}`}>
      <img src={img} alt="" />
      <div><b>{time}</b><h3>{title}</h3><p>{desc}</p></div>
    </article>
  )
}
