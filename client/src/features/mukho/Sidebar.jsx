import { NewChat, SideToggle, Today, Stamp, MapPin, Trash } from './icons'

const NAV = [['today', '오늘의 묵호', Today], ['stamp', '도장', Stamp], ['map', '지도', MapPin]]

export default function Sidebar({ tab, chat, count, total, slim, onToggle, onNew, onGo, onOpen }) {
  return (
    <div className={`gx-nav${slim ? ' gx-nav--slim' : ''}`}>
      <div className="gx-nav__top">
        {!slim && <b>동해사이</b>}
        <button type="button" className="gx-ib" aria-label={slim ? '사이드바 열기' : '사이드바 닫기'} onClick={onToggle}><SideToggle /></button>
      </div>
      <button type="button" className="gx-nav__row" title={slim ? '새 대화' : undefined} aria-label="새 대화" onClick={onNew}><NewChat /><span>새 대화</span></button>
      {NAV.map(([id, label, Icon]) => (
        <button key={id} type="button" className="gx-nav__row" title={slim ? label : undefined} aria-label={label} aria-current={tab === id ? 'page' : undefined} onClick={() => onGo(id)}><Icon on={tab === id} /><span>{label}</span></button>
      ))}
      <div className="gx-nav__list">
        {!slim && !!chat.threads.length && <><h2>최근</h2>
          <ul>{chat.threads.map((t) => (
            <li key={t.id} data-on={(tab === 'ask' && chat.id === t.id) || undefined}>
              <button type="button" onClick={() => onOpen(t.id)}>{t.title}</button>
              <button type="button" className="gx-ib" aria-label={`${t.title} 삭제`} onClick={() => chat.remove(t.id)}><Trash /></button>
            </li>))}</ul></>}
      </div>
      <button type="button" className="gx-nav__me" aria-label="내 여행" aria-current={tab === 'me' || tab === 'survey' ? 'page' : undefined} onClick={() => onGo('me')}>
        <svg className="gx-ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" /><circle cx="16" cy="16" r="13" pathLength="100" strokeDasharray={`${(count / total) * 100} 100`} opacity={count ? 1 : 0} /><path d="M14.4 14.6 13.6 21.4h4.8l-.8-6.8zM14.2 14.6v-2l1.8-1.9 1.8 1.9v2" /></svg><span><b>내 여행</b><small>도장 {count}/{total}</small></span>
      </button>
    </div>
  )
}
