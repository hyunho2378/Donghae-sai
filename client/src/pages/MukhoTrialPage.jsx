import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { MessageCircle, Compass, Stamp, Map as MapIcon, CircleUser, Menu, Share, Plus, ArrowUp, ChevronRight, X, Square, SquarePen, Trash2, ClipboardList, Download, Clock } from 'lucide-react'
import { SurveyQuestion } from '../components/ds'
import { BASE, FEST, GOAL, KEY, STATION, QUESTIONS, NIGHT, ART, km, walk, load, hhmm, short, today, kakao, PICKS, placeFor } from '../features/mukho/data'
import MukhoMap from '../features/mukho/MukhoMap'
import useMukhoChat from '../features/mukho/useMukhoChat'
import { Rows, Bubble, Picks, Options, PlaceCard, Prose, Sources } from '../features/mukho/parts'
import useMedia from '../features/mukho/useMedia'
import '../styles/mukho-ios.css'
import '../styles/mukho-web.css'
import { submitSurvey, flush, exportCsv, queueSize } from '../lib/surveySink'

// 첫 화면 사진의 원본 가로세로 비
const SHOT_RATIO = { alley: 618 / 399, light: 685 / 512, sky: 554 / 832, port: 710 / 472 }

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
  const talk = useMukhoChat()
  const { messages, busy } = talk
  const [draft, setDraft] = useState('')
  const [cat, setCat] = useState('추천')
  const [drawer, setDrawer] = useState(false)
  const [shared, setShared] = useState(false)
  const wide = useMedia('(min-width: 1024px)')
  const [panel, setPanel] = useState(null)
  const endRef = useRef(null)
  useEffect(() => {
    if ((tab !== 'map' && !panel) || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition((g) => setHere([g.coords.latitude, g.coords.longitude]), () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [tab, panel])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)) }, [s])
  useEffect(() => { flush() }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }, [toast])
  const lastRef = useRef(null)
  // 질문을 보내면 방금 보낸 말풍선이 머리 바로 아래로 온다. 답이 길어도 첫 줄부터 읽는다
  const follow = useRef(true)
  useEffect(() => {
    const off = () => { follow.current = false }
    addEventListener('wheel', off, { passive: true }); addEventListener('touchmove', off, { passive: true })
    return () => { removeEventListener('wheel', off); removeEventListener('touchmove', off) }
  }, [])
  useEffect(() => { follow.current = true }, [messages.length, talk.id, tab])
  useEffect(() => { if (tab === 'ask' && messages.length && follow.current) lastRef.current?.scrollIntoView({ block: 'start' }) }, [messages, talk.id, tab])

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
    try { if (navigator.share) await navigator.share({ title: '묵호 도장 여행', text, url: location.origin }); else { await navigator.clipboard.writeText(text + ' ' + location.origin); setShared(true); setToast('기록을 복사했어요') } } catch {}
  }
  const ask = async (id, text) => {
    if (busy) return
    if (id !== 'near') return talk.send(text, '', PICKS.find((o) => o.id === id)?.q || text)
    // 위치를 허락하면 지금 자리, 아니면 마지막 도장 자리나 묵호역에서 가장 가까운 도장 장소
    const at = await new Promise((ok) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((g) => ok([g.coords.latitude, g.coords.longitude]), () => ok(null), { enableHighAccuracy: true, timeout: 5000 }) : ok(null)))
    const from = at && km(at, STATION) < 3 ? at : lastPlace ? lastPlace.pos : STATION
    const spots = BASE.filter((p) => p.id !== 'stay' && !s.got[p.id])
    const p = (spots.length ? spots : BASE.filter((x) => x.id !== 'stay')).sort((a, b) => km(from, a.pos) - km(from, b.pos))[0]
    talk.send(text, '', `${p.name} 알려줘`)
  }
  const state = busy ? '찾는 중' : all ? '묵호 도장 여행 완주' : sheet?.done ? `${short(sheet.p.name)} 도장 찍음` : `다음 도장 ${short(next.name)}`
  const submitDraft = (e) => { e.preventDefault(); const v = draft.trim(); if (!v) return; setDraft(''); talk.send(v) }
  const composer = (
    <form className="gx-glass gx-input" onSubmit={submitDraft}>
      <button type="button" className="gx-plain" aria-label="번호로 고르기" onClick={() => (wide && !messages.length ? document.querySelector('.gx-home .gx-opts button')?.focus() : endRef.current?.scrollIntoView({ block: 'end' }))}><Plus /></button>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="묵호갈매에게 묻기" aria-label="묵호갈매에게 묻기" />
      {busy
        ? <button type="button" className="gx-send" aria-label="답변 멈추기" onClick={talk.stop}><Square fill="currentColor" /></button>
        : <button type="submit" className="gx-send" aria-label="보내기" disabled={!draft.trim()}><ArrowUp /></button>}
    </form>
  )
  const home = wide && tab === 'ask' && !messages.length
  const panelPlace = wide && tab === 'ask' ? places.find((p) => p.id === panel) : null
  const shots = (
    <ul className="gx-shots" aria-label="묵호 장소">
      {['alley', 'light', 'sky', 'port'].map((id) => places.find((p) => p.id === id)).map((p) => (
        <li key={p.id} style={{ '--ratio': SHOT_RATIO[p.id] }}>
          <button type="button" onClick={() => (wide ? setPanel(p.id) : setSheet({ p }))}>
            <img src={p.img} alt={p.name} />
            <b>{short(p.name)}</b>
            <small>{s.got[p.id] ? '도장 받음' : fromHere(p)}</small>
          </button>
        </li>
      ))}
    </ul>
  )
  const items = [['ask', '묻기', MessageCircle], ['today', '오늘', Compass], ['stamp', '도장', Stamp], ['map', '지도', MapIcon], ['me', '나', CircleUser]]
  const cur = tab === 'survey' ? 'me' : tab

  const feed = today()
  const feedFor = { sky: feed[0], light: feed[1], port: feed[2] }
  const catOf = { sky: '볼 곳', light: '볼 곳', alley: '볼 곳', port: '먹을 곳', stay: '쉴 곳', fest: '볼 곳' }
  const order = ['sky', 'light', 'alley', 'port', 'stay', 'fest']
  const list = order.map((id) => places.find((p) => p.id === id)).filter(Boolean).filter((p) => cat === '추천' || catOf[p.id] === cat)

  return (
    <div className={`gx${panelPlace ? ' gx--panel' : ''}`}>
      <Helmet><title>묵호 도장 여행 | 동해사이</title><meta name="theme-color" content="#F2F5FB" /></Helmet>
      {wide && (
        <aside className="gx-side" aria-label="메뉴">
          <h2>동해사이</h2>
          <nav style={{ '--i': items.findIndex(([id]) => id === cur) }}>
            {items.map(([id, label, Icon]) => <button key={id} type="button" aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" />{label}</button>)}
          </nav>
          {!!messages.length && <button type="button" className="gx-side__new" onClick={() => { talk.fresh(); go('ask') }}><SquarePen aria-hidden="true" />새 대화</button>}
          <div className="gx-side__me">
            <span className="gx-mini-ava"><img src={ART} alt="" /></span>
            <span><b>묵호갈매</b><small>{state}</small></span>
            <button type="button" className="gx-plain" aria-label="공유" onClick={shareTrip}><Share /></button>
          </div>
        </aside>
      )}
      <div className="gx-app">
        <header className="gx-top">
          <button type="button" className="gx-glass gx-circle" aria-label="메뉴" onClick={() => setDrawer(true)}><Menu /></button>
          <div className="gx-me">
            <span className="gx-glow" aria-hidden="true" />
            <span className={`gx-ava${busy ? ' gx-ava--busy' : ''}`}><img src={ART} alt="묵호갈매" /></span>
            <span className="gx-glass gx-name"><b>묵호갈매</b><small>{state}</small></span>
          </div>
          <button type="button" className="gx-glass gx-circle" aria-label="공유" onClick={shareTrip}><Share /></button>
        </header>

        <main key={tab} className={`gx-main gx-main--${tab}`}>
          {home && (
            <section className="gx-home">
              <span className="gx-ava"><img src={ART} alt="묵호갈매" /></span>
              <h1>{festival ? '무릉제의 묵호, 어디부터 갈까요' : '묵호, 어디부터 갈까요'}</h1>
              {composer}
              <Picks busy={busy} onPick={ask} />
              {shots}
            </section>
          )}

          {tab === 'ask' && !home && (
            <section className="gx-chat" aria-live="polite" aria-busy={busy}>
              <Bubble><p>묵호에 오셨군요. 저는 등대 모자를 쓴 갈매기 묵호갈매예요.</p></Bubble>
              {festival && <Bubble><p>무릉제 기간에는 동해웰빙레포츠타운 안내 부스에서도 도장을 받아요.</p></Bubble>}
              <Options title="어디부터 갈지 골라 주세요." busy={busy} onPick={ask} />
              {messages.map((m, i) => {
                if (m.role === 'user') return <div key={i} className="gx-mine" ref={i === messages.length - 2 ? lastRef : null}><Bubble me><p>{m.content}</p></Bubble></div>
                if (!m.content && !m.done) return <div key={i} className="gx-b gx-typing" role="status" aria-label="찾는 중"><i /><i /><i /></div>
                const p = m.done && !m.cut ? placeFor(messages[i - 1], m.content, places) : null
                const end = i === messages.length - 1
                return (
                  <div key={i} className="gx-turn">
                    <Bubble>
                      {m.content ? <Prose text={m.content} /> : <p>답변을 멈췄어요.</p>}
                      {m.cut && <><p>답변이 중간에 끊겼어요.</p><button type="button" className="gx-decide" disabled={busy} onClick={talk.retry}>다시 묻기</button></>}
                      {m.done && <Sources m={m} />}
                    </Bubble>
                    {p && <PlaceCard p={p} got={s.got[p.id]} walkText={p.pos && fromHere(p)} onMap={wide && p.pos ? setPanel : undefined} />}
                    {p?.stamp && !s.got[p.id] && (
                      <Bubble><p>{short(p.name)}에 도착하면 도장을 받아요.</p>
                        <button type="button" className="gx-decide" onClick={() => setSheet({ p })}>{short(p.name)} 도장 받기</button>
                      </Bubble>
                    )}
                    {end && m.done && !m.cut && !['emergency', 'harm', 'selfharm'].includes(m.route) && <Options title="다른 곳도 찾아 드릴까요." busy={busy} onPick={ask} />}
                  </div>
                )
              })}
              <div ref={endRef} />
            </section>
          )}

          {tab === 'today' && (<div className="gx-cols">
            <div>
            <h1 className="gx-title">오늘 묵호</h1>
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
                      {f && <span className={`gx-tag${f[2] ? ' gx-tag--warn' : ''}`}><Clock aria-hidden="true" />{f[0]}</span>}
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
              <div className="gx-prog"><b>{festival ? '묵호 도장 여행, 무릉제 기간' : '묵호 도장 여행'}</b><span>{count}/{places.length}</span></div>
              <div className="gx-bar" role="progressbar" aria-valuemin={0} aria-valuemax={places.length} aria-valuenow={count}><i style={{ width: `${(count / places.length) * 100}%` }} /></div>
              <div className="gx-stamps">
                {places.map((p) => {
                  const t = s.got[p.id]
                  return (
                    <button key={p.id} type="button" className={`gx-st${t ? ' gx-st--on' : ''}${p.id === last ? ' gx-st--new' : ''}`} style={{ '--c': p.color }} aria-label={`${p.name} 도장${t ? ' 받음' : ''}`} onClick={() => setSheet({ p })}>
                      <span>{t ? <img src={p.art} alt="" /> : <Plus aria-hidden="true" />}</span>
                      <b>{short(p.name)}</b>
                      <small>{t ? hhmm(t) : '도장 전'}</small>
                    </button>
                  )
                })}
              </div>
              <p className="gx-off">인터넷 없이도 이 휴대폰에 저장돼요</p>
            </section>
            <div className="gx-turn gx-turn--bot">
              <div className="gx-mini-ava"><img src={ART} alt="" /></div>
              {s.claimed ? (
                <Bubble><p>수령 자리에서 이 코드를 보여 주세요.</p><div className="gx-code">{code}</div>
                  <Rows rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00']]} /></Bubble>
              ) : open ? (
                <Bubble><p>도장을 묵호갈매 스티커로 바꿀 수 있어요. 바꾸면 도장 판이 수령 완료로 바뀌고 되돌릴 수 없어요.</p>
                  <Rows rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00']]} />
                  <button type="button" className="gx-decide" onClick={() => { setS((x) => ({ ...x, claimed: Date.now() })); setToast('스티커 수령 코드를 만들었어요') }}>스티커로 바꾸기</button>
                </Bubble>
              ) : (
                <Bubble><p>{next ? `다음 도장은 ${short(next.name)}예요. 도장을 더 모으면 스티커로 바꿀 수 있어요.` : ''}</p>
                  {next && <button type="button" className="gx-decide" onClick={() => setSheet({ p: next })}>{short(next.name)} 보기</button>}
                </Bubble>
              )}
            </div>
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
            <h1 className="gx-title">나의 묵호</h1>
            <section className={`gx-group gx-done${all ? ' gx-done--all' : ''}`}>
              <img src={all ? '/images/character/galmae-v3.png' : ART} alt="" />
              <div><h3>{all ? '묵호 도장 여행 완주' : '묵호 도장 여행 중'}</h3><p>{all ? `${short(places[0].name)}에서 ${short(places[places.length - 1].name)}까지` : `다음 도장 ${short(next.name)}`}</p></div>
            </section>
            <section className="gx-group">
              <div className="gx-prog"><b>남긴 도장</b><span>{count}/{places.length}</span></div>
              <Rows rows={places.map((p) => [p.name, s.got[p.id] ? `${hhmm(s.got[p.id])} 받음` : '아직'])} />
            </section>
            <ul className="gx-group gx-menu">
              <li><button type="button" onClick={() => go('survey')}><span className="gx-sq" style={{ '--c': '#1C3F95' }}><ClipboardList /></span>{s.sent ? '설문 완료' : '묵호 도장 여행 설문'}<ChevronRight /></button></li>
              <li><button type="button" onClick={shareTrip}><span className="gx-sq" style={{ '--c': '#DE3131' }}><Share /></span>{shared ? '기록을 복사했어요' : '여행 기록 공유'}<ChevronRight /></button></li>
              {!!talk.threads.length && <li><button type="button" onClick={() => { if (window.confirm('이 기기에 남은 대화를 모두 지울까요?')) { talk.clear(); setToast('대화를 모두 지웠어요') } }}><span className="gx-sq" style={{ '--c': '#44557A' }}><Trash2 /></span>대화 모두 지우기<ChevronRight /></button></li>}
              {admin && <li><button type="button" onClick={() => { const b = new Blob(['\ufeff' + exportCsv()], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mukho_survey.csv'; a.click() }}><span className="gx-sq" style={{ '--c': '#0A7A5A' }}><Download /></span>운영자 설문 내려받기, {queueSize()}건<ChevronRight /></button></li>}
            </ul>
            <p className="gx-foot">대화는 이 기기에만 30일 동안 남아요.<br />묵호갈매 제작 로캐모아, 문의 ekjjodia@naver.com</p>
          </>)}

          {tab === 'survey' && (<>
            <h1 className="gx-title">설문</h1>
            {s.sent ? <div className="gx-turn"><Bubble><p>답해 주셔서 고마워요. 묵호에서 또 만나요.</p></Bubble></div> : (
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

        <div className="gx-dock">
          {tab === 'ask' && !home && composer}
          <nav className="gx-glass gx-tabs" aria-label="묵호 도장 여행" style={{ '--i': items.findIndex(([id]) => id === cur) }}>
            {items.map(([id, label, Icon]) => (
              <button key={id} type="button" aria-label={label} aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" /></button>
            ))}
          </nav>
        </div>
        {toast && <div className="gx-toast" role="status">{toast}</div>}
      </div>

      {panelPlace && (
        <aside className="gx-panel" aria-label={`${panelPlace.name} 지도`}>
          <div className="gx-panel__head"><h2>{panelPlace.name}</h2><button type="button" className="gx-glass gx-circle" aria-label="닫기" onClick={() => setPanel(null)}><X /></button></div>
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
          <aside className="gx-drawer" onClick={(e) => e.stopPropagation()} aria-label="메뉴">
            <h2>동해사이</h2>
            <p className="gx-sec">탭</p>
            {items.map(([id, label, Icon]) => <button key={id} type="button" aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" />{label}</button>)}
            {!!talk.threads.length && <><p className="gx-sec">대화</p>
              <button type="button" onClick={() => { talk.fresh(); go('ask') }}><SquarePen aria-hidden="true" />새 대화</button>
              {talk.threads.slice(0, 5).map((t) => <button key={t.id} type="button" onClick={() => { talk.open(t.id); go('ask') }}><MessageCircle aria-hidden="true" /><span className="gx-cut">{t.title}</span></button>)}</>}
            <p className="gx-drawer__note">{festival ? '무릉제 기간 도장이 열려 있어요.' : '묵호 도장 여행 시범 운영'}</p>
          </aside>
        </div>
      )}

      {sheet && (
        <div className="gx-scrim gx-scrim--sheet" onClick={() => setSheet(null)}>
          <div className="gx-sheet" role="dialog" aria-modal="true" aria-label={`${sheet.p.name} 도장`} onClick={(e) => e.stopPropagation()}>
            <div className="gx-grab" />
            <button type="button" className="gx-glass gx-circle gx-close" aria-label="닫기" onClick={() => setSheet(null)}><X /></button>
            <div className={`gx-stampbig${s.got[sheet.p.id] ? ' gx-stampbig--on' : ''}${sheet.done ? ' gx-stampbig--new' : ''}`} style={{ '--c': sheet.p.color }}><img src={sheet.p.art} alt="" /></div>
            <h2>{sheet.done ? `${short(sheet.p.name)} 도장을 찍었어요` : sheet.p.name}</h2>
            <p className="gx-sheet__sub">{sheet.done ? `${count}/${places.length}, 이 휴대폰에 저장했어요` : s.got[sheet.p.id] ? `${hhmm(s.got[sheet.p.id])} 도장 받음` : sheet.p.stamp}</p>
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
