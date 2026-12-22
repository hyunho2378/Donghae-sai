import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { SurveyQuestion } from '../components/ds'
import { BASE, FEST, GOAL, KEY, STATION, QUESTIONS, NIGHT, ART, STARTS, km, walk, load, hhmm, short, today, kakao } from '../features/mukho/data'
import MukhoMap from '../features/mukho/MukhoMap'
import Sidebar from '../features/mukho/Sidebar'
import Composer from '../features/mukho/Composer'
import Conversation from '../features/mukho/Conversation'
import useMukhoChat from '../features/mukho/useMukhoChat'
import { Rows } from '../features/mukho/parts'
import { NewChat, Menu, Share, Plus, Chevron, Close, Clock, Survey, Save, Trash } from '../features/mukho/icons'
import useMedia from '../features/mukho/useMedia'
import '../styles/mukho-ios.css'
import '../styles/mukho-web.css'
import '../styles/mukho-chat.css'
import { submitSurvey, flush, exportCsv, queueSize } from '../lib/surveySink'

export default function MukhoTrialPage() {
  const [params, setParams] = useSearchParams()
  const festival = params.get('mode') === 'festival'
  const admin = params.get('admin') === '1'
  const places = useMemo(() => (festival ? [...BASE, FEST] : BASE), [festival])
  const tabs = ['ask', 'today', 'stamp', 'map', 'me', 'survey']
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'ask'
  const go = (t) => { const n = new URLSearchParams(params); t === 'ask' ? n.delete('tab') : n.set('tab', t); setParams(n); setDrawer(false); setPanel(null); window.scrollTo(0, 0) }
  const [s, setS] = useState(load)
  const [sheet, setSheet] = useState(null)
  const [last, setLast] = useState(null)
  const [toast, setToast] = useState(null)
  const [qi, setQi] = useState(0)
  const [here, setHere] = useState(null)
  const chat = useMukhoChat()
  const [near, setNear] = useState(null)
  const [slim, setSlim] = useState(() => localStorage.getItem('mukho-side') === 'slim')
  const [cat, setCat] = useState('추천')
  const [drawer, setDrawer] = useState(false)
  const [shared, setShared] = useState(false)
  const wide = useMedia('(min-width: 1024px)')
  const [panel, setPanel] = useState(null)
  useEffect(() => {
    if ((tab !== 'map' && !panel) || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition((g) => setHere([g.coords.latitude, g.coords.longitude]), () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [tab, panel])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)) }, [s])
  useEffect(() => { flush() }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }, [toast])

  const count = places.filter((p) => s.got[p.id]).length
  const open = count >= GOAL
  const all = count === places.length
  const next = places.find((p) => !s.got[p.id])
  const lastPlace = places.find((p) => p.id === last)
  const code = useMemo(() => `MH${String(Math.abs([...JSON.stringify(Object.keys(s.got).sort())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 10000).padStart(4, '0')}`, [s.got])
  const fromHere = (p) => walk(km(lastPlace ? lastPlace.pos : STATION, p.pos)).replace('걸어서 ', '')

  const take = (p) => {
    if (s.got[p.id]) return
    setS((v) => ({ ...v, got: { ...v.got, [p.id]: Date.now() } }))
    setLast(p.id); setSheet({ p, done: true })
  }
  const shareTrip = async () => {
    const text = `묵호 도장 여행. ${places.filter((p) => s.got[p.id]).map((p) => p.name).join(' ')}`
    try { if (navigator.share) await navigator.share({ title: '묵호 도장 여행', text, url: location.origin + '/mukho' }); else { await navigator.clipboard.writeText(text + ' ' + location.origin + '/mukho'); setShared(true); setToast('기록을 복사했어요') } } catch {}
  }
  const ask = (text) => { if (tab !== 'ask') go('ask'); chat.send(text, near ? `지금 ${near} 근처에 있어.` : '') }
  const locate = () => {
    if (!navigator.geolocation) return setToast('위치를 쓸 수 없어요')
    navigator.geolocation.getCurrentPosition((g) => {
      const at = [g.coords.latitude, g.coords.longitude]
      const best = [...BASE.filter((p) => p.id !== 'stay').map((p) => [p.name, km(at, p.pos)]), ['묵호역', km(at, STATION)]].sort((a, b) => a[1] - b[1])[0]
      if (best[1] > 3) setToast('묵호에 도착하면 위치를 쓸 수 있어요'); else setNear(best[0])
    }, () => setToast('위치 권한을 켜 주세요'), { enableHighAccuracy: true, timeout: 8000 })
  }
  const fold = () => (wide ? setSlim((v) => { localStorage.setItem('mukho-side', v ? 'open' : 'slim'); return !v }) : setDrawer(false))
  const home = tab === 'ask' && !chat.messages.length
  const panelPlace = wide && tab === 'ask' ? places.find((p) => p.id === panel) : null
  const composer = <Composer busy={chat.busy} onSend={ask} onStop={chat.stop} near={near} onLocate={locate} onClearNear={() => setNear(null)} onGo={go} />
  const side = <Sidebar tab={tab} chat={chat} count={count} total={places.length} slim={wide && slim} onToggle={fold} onGo={go}
    onNew={() => { chat.fresh(); go('ask') }} onOpen={(id) => { chat.open(id); go('ask') }} />

  const feed = today()
  const feedFor = { sky: feed[0], light: feed[1], port: feed[2] }
  const catOf = { sky: '볼 곳', light: '볼 곳', alley: '볼 곳', port: '먹을 곳', stay: '쉴 곳', fest: '볼 곳' }
  const order = ['sky', 'light', 'alley', 'port', 'stay', 'fest']
  const list = order.map((id) => places.find((p) => p.id === id)).filter(Boolean).filter((p) => cat === '추천' || catOf[p.id] === cat)

  return (
    <div className={`gx${panelPlace ? ' gx--panel' : ''}${slim ? ' gx--slim' : ''}`}>
      <Helmet><title>묵호 도장 여행 | 동해사이</title><meta name="theme-color" content="#121214" /></Helmet>
      {wide && <aside className="gx-side" aria-label="메뉴">{side}</aside>}
      <div className={`gx-app${home ? ' gx-app--home' : ''}`}>
        <header className="gx-head">
          <button type="button" className="gx-ib gx-head__menu" aria-label="메뉴" onClick={() => setDrawer(true)}><Menu /></button>
          <b>동해사이</b>
          <button type="button" className="gx-ib gx-head__new" aria-label="새 대화" onClick={() => { chat.fresh(); go('ask') }}><NewChat /></button>
        </header>

        <main key={tab} className={`gx-main gx-main--${tab}`}>
          {home && (
            <section className="gx-home">
              <img className="gx-home__face" src={ART} alt="묵호갈매" />
              <h1>{festival ? '무릉제에서 뭐 할까요?' : '오늘 묵호에서 뭐 할까요?'}</h1>
              {wide && composer}
              <ul className="gx-starts">
                {STARTS.map((x) => <li key={x.q} style={{ '--ratio': x.ratio }}><button type="button" onClick={() => ask(x.q)}><img src={x.img} alt="" /><span>{x.q}</span></button></li>)}
              </ul>
            </section>
          )}
          {tab === 'ask' && !home && <Conversation chat={chat} places={places} fromHere={fromHere} onSend={ask} onPlace={(p) => (wide ? setPanel(p.id) : setSheet({ p }))} />}

          {tab === 'today' && (<div className="gx-cols">
            <div>
            <h1 className="gx-title">오늘의 묵호</h1>
            <div className="gx-chips" role="tablist">
              {['추천', '볼 곳', '먹을 곳', '쉴 곳'].map((c) => <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)}>{c}</button>)}
            </div>
            <p className="gx-sec">지금 갈 만한 곳</p>
            <ul className="gx-list">
              {list.map((p) => {
                const f = feedFor[p.id]
                return (
                  <li key={p.id}>
                    <span className="gx-ico" style={{ '--c': p.color }}><img src={p.art} alt="" /></span>
                    <div>
                      {f && <span className={`gx-tag${f[2] ? ' gx-tag--warn' : ''}`}><Clock />{f[0]}</span>}
                      <h3>{p.name}</h3>
                      <p>{f ? f[1] : p.say}</p>
                      <div className="gx-row"><small>{s.got[p.id] ? `${hhmm(s.got[p.id])} 도장 받음` : p.hours[0]}</small><a className="gx-mini" href={kakao(p)} target="_blank" rel="noreferrer">가기</a></div>
                    </div>
                  </li>
                )
              })}
            </ul>
            </div>
            <div>
            <p className="gx-sec">묵호 1박 코스</p>
            <ol className="gx-group gx-course">
              {NIGHT.map(([t, h, p]) => <li key={t + h}><b>{t}</b><div><h3>{h}</h3><p>{p}</p></div></li>)}
            </ol>
            </div>
          </div>)}

          {tab === 'stamp' && (<>
            <h1 className="gx-title">도장</h1>
            <section className="gx-group">
              <div className="gx-prog"><b>{festival ? '무릉제 도장 여행' : '묵호 도장 여행'}</b><span>{count}/{places.length}</span></div>
              <div className="gx-bar" role="progressbar" aria-valuemin={0} aria-valuemax={places.length} aria-valuenow={count}><i style={{ width: `${(count / places.length) * 100}%` }} /></div>
              <div className="gx-stamps">
                {places.map((p) => {
                  const t = s.got[p.id]
                  return (
                    <button key={p.id} type="button" className={`gx-st${t ? ' gx-st--on' : ''}${p.id === last ? ' gx-st--new' : ''}`} style={{ '--c': p.color }} aria-label={`${p.name} 도장${t ? ' 받음' : ''}`} onClick={() => setSheet({ p })}>
                      <span>{t ? <img src={p.art} alt="" /> : <Plus />}</span>
                      <b>{short(p.name)}</b>
                      <small>{t ? hhmm(t) : '도장 전'}</small>
                    </button>
                  )
                })}
              </div>
            </section>
            <section className="gx-group gx-gift">
              {s.claimed ? (<>
                <h2>스티커 수령 코드</h2><div className="gx-code">{code}</div>
                <Rows rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00']]} />
              </>) : open ? (<>
                <h2>묵호갈매 스티커로 바꾸기</h2>
                <Rows rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00']]} />
                <button type="button" className="gx-btn" onClick={() => { if (!window.confirm('스티커로 바꾸면 되돌릴 수 없어요. 바꿀까요?')) return; setS((x) => ({ ...x, claimed: Date.now() })); setToast('스티커 수령 코드를 만들었어요') }}>스티커로 바꾸기</button>
              </>) : next && (<>
                <h2>다음 도장 {short(next.name)}</h2>
                <Rows rows={[['찾는 곳', next.find], ['걷는 시간', fromHere(next)]]} />
                <button type="button" className="gx-btn" onClick={() => setSheet({ p: next })}>{short(next.name)} 보기</button>
              </>)}
            </section>
          </>)}

          {tab === 'map' && (<div className="gx-cols gx-cols--map">
            <div className="gx-mapwrap"><h1 className="gx-title">지도</h1><MukhoMap places={places} got={s.got} nextId={next?.id} here={here} /></div>
            <ul className="gx-list">
              {places.map((p, i) => (
                <li key={p.id} role="button" tabIndex={0} onClick={() => setSheet({ p })} onKeyDown={(e) => { if (e.key === 'Enter') setSheet({ p }) }}>
                  <span className={`gx-num${s.got[p.id] ? ' gx-num--on' : ''}`} style={{ '--c': p.color }}>{i + 1}</span>
                  <div>
                    <h3>{p.name}</h3>
                    <p>{s.got[p.id] ? `${hhmm(s.got[p.id])} 도장 받음` : `${i ? '앞 장소에서' : '묵호역에서'} ${walk(km(i ? places[i - 1].pos : STATION, p.pos))}`}</p>
                    <div className="gx-row"><small>{p.hint}</small><a className="gx-mini" href={kakao(p)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>가기</a></div>
                  </div>
                </li>
              ))}
            </ul>
          </div>)}

          {tab === 'me' && (<>
            <h1 className="gx-title">내 여행</h1>
            <section className={`gx-group gx-done${all ? ' gx-done--all' : ''}`}>
              <img src={all ? '/images/character/galmae-v1.png' : ART} alt="" />
              <div><h3>{all ? '묵호 도장 여행 완주' : '묵호 도장 여행 중'}</h3><p>{all ? `${short(places[0].name)}에서 ${short(places[places.length - 1].name)}까지` : `다음 도장 ${short(next.name)}`}</p></div>
            </section>
            <section className="gx-group">
              <div className="gx-prog"><b>남긴 도장</b><span>{count}/{places.length}</span></div>
              <Rows rows={places.map((p) => [p.name, s.got[p.id] ? `${hhmm(s.got[p.id])} 받음` : '아직'])} />
            </section>
            <ul className="gx-group gx-menu">
              <li><button type="button" onClick={() => go('survey')}><span className="gx-sq" style={{ '--c': '#1C3F95' }}><Survey /></span>{s.sent ? '설문 완료' : '묵호 도장 여행 설문'}<Chevron /></button></li>
              <li><button type="button" onClick={shareTrip}><span className="gx-sq" style={{ '--c': '#DE3131' }}><Share /></span>{shared ? '기록을 복사했어요' : '여행 기록 공유'}<Chevron /></button></li>
              {!!chat.threads.length && <li><button type="button" onClick={() => { if (window.confirm('이 기기에 남은 대화를 모두 지울까요?')) { chat.clear(); setToast('대화를 모두 지웠어요') } }}><span className="gx-sq" style={{ '--c': '#4A4A55' }}><Trash /></span>대화 모두 지우기<Chevron /></button></li>}
              {admin && <li><button type="button" onClick={() => { const b = new Blob(['\ufeff' + exportCsv()], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mukho_survey.csv'; a.click() }}><span className="gx-sq" style={{ '--c': '#0A7A5A' }}><Save /></span>운영자 설문 내려받기 {queueSize()}건<Chevron /></button></li>}
            </ul>
            <p className="gx-foot">대화는 이 기기에만 30일 동안 남아요.<br />묵호갈매 제작 로캐모아<br />문의 ekjjodia@naver.com</p>
          </>)}

          {tab === 'survey' && (<>
            <h1 className="gx-title">설문</h1>
            {s.sent ? <section className="gx-group"><h2>설문을 마쳤어요</h2></section> : (
              <section className="gx-group gx-survey">
                <div className="gx-prog"><b>묵호 도장 여행 설문</b><span>{qi + 1}/{QUESTIONS.length}</span></div>
                <div className="gx-bar"><i style={{ width: `${((qi + 1) / QUESTIONS.length) * 100}%` }} /></div>
                <SurveyQuestion key={QUESTIONS[qi].id} no={qi + 1} q={QUESTIONS[qi]} value={s.answers[QUESTIONS[qi].id]}
                  onChange={(v) => { setS((x) => ({ ...x, answers: { ...x.answers, [QUESTIONS[qi].id]: v } })); if (qi < QUESTIONS.length - 1) setTimeout(() => setQi((n) => Math.min(n + 1, QUESTIONS.length - 1)), 220) }} />
                <div className="gx-pair">
                  <button type="button" className="gx-btn gx-btn--glass" disabled={qi === 0} onClick={() => setQi((n) => n - 1)}>이전</button>
                  {qi < QUESTIONS.length - 1
                    ? <button type="button" className="gx-btn" disabled={!s.answers[QUESTIONS[qi].id]} onClick={() => setQi((n) => n + 1)}>다음</button>
                    : <button type="button" className="gx-btn" disabled={!QUESTIONS.every((q) => s.answers[q.id])}
                      onClick={async () => { await submitSurvey({ ...s.answers, stamps: count, festival }); setS((x) => ({ ...x, sent: true })) }}>제출</button>}
                </div>
              </section>
            )}
          </>)}
        </main>

        {tab === 'ask' && !(home && wide) && <div className="gx-dock">{composer}</div>}
        {toast && <div className="gx-toast" role="status">{toast}</div>}
      </div>

      {panelPlace && (
        <aside className="gx-panel" aria-label={`${panelPlace.name} 지도`}>
          <div className="gx-panel__head"><h2>{panelPlace.name}</h2><button type="button" className="gx-glass gx-circle" aria-label="닫기" onClick={() => setPanel(null)}><Close /></button></div>
          <MukhoMap places={places} got={s.got} nextId={panelPlace.id} here={here} />
          <Rows rows={[['찾는 곳', panelPlace.find], ['운영 시간', panelPlace.hours]]} />
          <div className="gx-pair">
            <a className="gx-btn gx-btn--glass" href={kakao(panelPlace)} target="_blank" rel="noreferrer">길찾기</a>
            {!s.got[panelPlace.id] && <button type="button" className="gx-btn" onClick={() => setSheet({ p: panelPlace })}>도장 받기</button>}
          </div>
        </aside>
      )}

      {drawer && !wide && (
        <div className="gx-scrim" onClick={() => setDrawer(false)}>
          <aside className="gx-drawer" onClick={(e) => e.stopPropagation()} aria-label="메뉴">{side}</aside>
        </div>
      )}

      {sheet && (
        <div className="gx-scrim gx-scrim--sheet" onClick={() => setSheet(null)}>
          <div className="gx-sheet" role="dialog" aria-modal="true" aria-label={`${sheet.p.name} 도장`} onClick={(e) => e.stopPropagation()}>
            <div className="gx-grab" />
            <button type="button" className="gx-glass gx-circle gx-close" aria-label="닫기" onClick={() => setSheet(null)}><Close /></button>
            <div className={`gx-stampbig${s.got[sheet.p.id] ? ' gx-stampbig--on' : ''}${sheet.done ? ' gx-stampbig--new' : ''}`} style={{ '--c': sheet.p.color }}><img src={sheet.p.art} alt="" /></div>
            <h2>{sheet.done ? `${short(sheet.p.name)} 도장을 찍었어요` : sheet.p.name}</h2>
            <p className="gx-sheet__sub">{sheet.done ? `도장 ${count}/${places.length}` : s.got[sheet.p.id] ? `${hhmm(s.got[sheet.p.id])} 도장 받음` : sheet.p.stamp}</p>
            {!sheet.done && <Rows rows={[['찾는 곳', sheet.p.find], ['운영 시간', sheet.p.hours]]} />}
            {sheet.done && next && <Rows rows={[['다음 도장', next.name], ['걷는 시간', fromHere(next)]]} />}
            <div className="gx-pair">
              {sheet.done
                ? (next ? <><button type="button" className="gx-btn gx-btn--glass" onClick={() => setSheet(null)}>닫기</button><button type="button" className="gx-btn" onClick={() => setSheet({ p: next })}>다음 장소</button></> : <button type="button" className="gx-btn gx-btn--full" onClick={() => { setSheet(null); go('me') }}>완주 기록 보기</button>)
                : s.got[sheet.p.id]
                  ? <button type="button" className="gx-btn gx-btn--glass gx-btn--full" onClick={() => setSheet(null)}>닫기</button>
                  : <><a className="gx-btn gx-btn--glass" href={kakao(sheet.p)} target="_blank" rel="noreferrer">길찾기</a><button type="button" className="gx-btn" onClick={() => take(sheet.p)}>도장 받기</button></>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
