import { useEffect, useRef, useState } from 'react'
import { Plus, Send, Stop, Locate, MapPin, Stamp, Close } from './icons'

export default function Composer({ busy, onSend, onStop, near, onLocate, onClearNear, onGo }) {
  const [v, setV] = useState('')
  const [menu, setMenu] = useState(false)
  const area = useRef(null), box = useRef(null)
  useEffect(() => { const e = area.current; e.style.height = 'auto'; e.style.height = `${Math.min(e.scrollHeight, 192)}px` }, [v])
  useEffect(() => {
    if (!menu) return
    const f = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) setMenu(false) }
    document.addEventListener('pointerdown', f); document.addEventListener('keydown', f)
    return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', f) }
  }, [menu])
  const submit = (e) => { e?.preventDefault(); if (busy || !v.trim()) return; onSend(v); setV('') }
  const pick = (f) => () => { setMenu(false); f() }
  return (
    <>
    <form className="gx-compose" onSubmit={submit}>
      {near && <span className="gx-near"><Locate />{near} 근처<button type="button" aria-label="위치 빼기" onClick={onClearNear}><Close /></button></span>}
      <textarea ref={area} rows={1} value={v} maxLength={500} placeholder="무엇이든 물어보세요" aria-label="메시지" onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e) }} />
      <div className="gx-compose__add" ref={box}>
        <button type="button" className="gx-ib" aria-label="추가" aria-expanded={menu} onClick={() => setMenu(!menu)}><Plus /></button>
        {menu && (
          <div className="gx-pop" role="menu">
            <button type="button" role="menuitem" onClick={pick(onLocate)}><Locate />현재 위치 추가</button>
            <button type="button" role="menuitem" onClick={pick(() => onGo('map'))}><MapPin />지도 열기</button>
            <button type="button" role="menuitem" onClick={pick(() => onGo('stamp'))}><Stamp />도장 받기</button>
          </div>
        )}
      </div>
      {busy
        ? <button type="button" className="gx-send" aria-label="답변 중지" onClick={onStop}><Stop /></button>
        : <button type="submit" className="gx-send" aria-label="보내기" disabled={!v.trim()}><Send /></button>}
    </form>
    <p className="gx-note">AI가 답해요. 시간과 요금은 가기 전에 확인해 주세요.</p>
    </>
  )
}
