import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { MessageCircle, Compass, Stamp, Map as MapIcon, CircleUser, Menu, Share, Plus, ArrowUp, ChevronRight, X, ClipboardList, Download, Clock } from 'lucide-react'
import { SurveyQuestion } from '../components/ds'
import '../styles/mukho-ios.css'
import { submitSurvey, flush, exportCsv, queueSize } from '../lib/surveySink'

// 묵호권 도장 장소. 좌표 출처 OpenStreetMap(2026. 12. 16. 조회), 스카이밸리와 숙소는 대략값
const BASE = [
  { id: 'alley', name: '논골담길', stamp: '골목 도장', color: '#0A7A5A', art: '/images/character/galmae-v1.png', hint: '골목 입구 안내판', img: '/images/places/nongol-damgil.jpg', pos: [37.5537, 129.1163],
    find: '묵호항 건너편 골목 입구 안내판', say: '등대에서 골목을 따라 내려오면 오르막 없이 벽화와 바다를 볼 수 있어요.', hours: '상시 개방, 주민이 사는 골목이라 밤늦게는 조용히 걸어요' },
  { id: 'light', name: '묵호등대', stamp: '등대 도장', color: '#D7261F', art: '/images/character/galmae-main.png', hint: '등대 앞 마당', img: '/images/places/mukho-lighthouse.jpg', pos: [37.5545, 129.1186],
    find: '등대 앞 마당 해양문화공간 입구', say: '제 모자랑 같은 빨간 등대예요. 등대 앞에서 같이 사진 찍어요.', hours: '등대 전망대 09:00~17:00, 연중무휴' },
  { id: 'sky', name: '도째비골 스카이밸리', stamp: '하늘길 도장', color: '#0062F0', art: '/images/character/galmae-v2.png', hint: '매표소 앞', img: '/images/places/dokkaebi-skyvalley.jpg', pos: [37.5572, 129.1196],
    find: '스카이밸리 매표소 앞', say: '스카이워크 끝에 서면 발아래가 바다예요. 월요일은 쉬어요.', hours: '겨울 10:00~17:00, 표는 16:30까지, 월요일 휴장' },
  { id: 'port', name: '묵호항', stamp: '저녁 도장', color: '#B85C00', art: '/images/character/galmae-v3.png', hint: '활어 판매장 입구', img: '/images/places/mukho-port.jpg', pos: [37.5508, 129.1170],
    find: '묵호항 활어 판매장 입구', say: '저녁은 묵호항에서 먹고 해랑전망대에서 밤바다를 봐요.', hours: '활어 판매장 겨울 06:00~19:30, 해랑전망대 21:00까지' },
  { id: 'stay', name: '제휴 숙소', stamp: '하룻밤 도장', color: '#081633', art: '/images/character/galmae-v4.png', hint: '안내 데스크', img: '/images/character/galmae-v4.png', pos: [37.5478, 129.1098],
    find: '숙소 안내 데스크', say: '내일 아침 8시에 어달 해변 산책길을 알려 드릴게요. 푹 쉬어요.', hours: '체크인 시간은 숙소마다 달라요' }
]
const FEST = { id: 'fest', name: '무릉제 행사장', stamp: '무릉제 도장', color: '#6B2FB3', art: '/images/character/galmae-v3.png', hint: '안내 부스', img: '/images/character/galmae-v3.png', pos: [37.5160, 129.1030],
  find: '동해웰빙레포츠타운 안내 부스', say: '무릉제 행렬을 보고 오셨어요? 행사장 도장도 꼭 받아 가요.', hours: '축제 기간 행사장 운영 시간' }

const GOAL = 3
const KEY = 'locamoa-mukho-trial-v2'
const STATION = [37.5461, 129.1075]
const QUESTIONS = [
  { id: 'q1', text: '묵호갈매가 묵호와 어울린다고 느끼시나요', type: 'scale' },
  { id: 'q2', text: '다음 장소 안내를 보고 실제로 다음 장소에 가셨나요', type: 'choice', options: ['예', '아니요'] },
  { id: 'q3', text: '오늘 동해에서 하룻밤 묵을 계획이 있으신가요', type: 'choice', options: ['예', '아니요', '고민 중'] },
  { id: 'q4', text: '저녁과 아침 코스 안내가 숙박 결정에 도움이 되었나요', type: 'scale' },
  { id: 'q5', text: '완주 보상으로 받고 싶은 굿즈를 골라 주세요', type: 'choice', options: ['아크릴 키링', '엽서', '스티커', '아크릴 스탠드', '냉장고 자석', '인형 키링'] },
  { id: 'q6', text: '묵호를 다시 찾을 의향이 있으신가요', type: 'scale' }
]
const NIGHT = [
  ['14:30', '묵호역 도착', '짐은 숙소에 먼저 맡기고 택시로 등대 주차장까지 올라가요.', '/images/regions/mukho.jpg'],
  ['15:00', '묵호등대', '전망대는 17시에 닫아요. 먼저 올라가 바다를 내려다봐요.', '/images/places/mukho-lighthouse.jpg'],
  ['15:30', '도째비골 스카이밸리', '겨울에는 표를 16시 30분까지 팔아요. 월요일은 쉬어요.', '/images/places/dokkaebi-skyvalley.jpg'],
  ['16:30', '논골담길', '골목을 따라 내려오며 골목 도장을 받아요.', '/images/places/nongol-damgil.jpg'],
  ['17:30', '묵호항 저녁', '가게가 일찍 닫는 편이라 저녁은 이르게 먹어요.', '/images/places/mukho-port.jpg'],
  ['19:00', '해랑전망대 야경', '밤 9시까지 열어요. 바다 위 다리에서 불 켜진 등대를 봐요.', '/images/places/mukho-lighthouse.jpg'],
  ['08:00', '어달 해변 산책', '다음 날 아침 해변을 걷고 하룻밤 도장을 받아요.', '/images/character/galmae-v4.png']
]

function km([a, b], [c, d]) {
  const R = 6371, r = Math.PI / 180
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}
const walk = (k) => `걸어서 약 ${Math.max(1, Math.round((k * 1.3) / 4.2 * 60))}분`
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { got: {}, answers: {}, sent: false } } catch { return { got: {}, answers: {}, sent: false } } }
const hhmm = (t) => new Date(t).toTimeString().slice(0, 5)

const Z = 16
const tx = (lon) => ((lon + 180) / 360) * 2 ** Z
const ty = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z }

function MukhoMap({ places, got, nextId, here }) {
  const pts = [...places.map((p) => p.pos), STATION]
  const lat = pts.map((p) => p[0]), lon = pts.map((p) => p[1])
  const pad = 0.0022
  const x0 = tx(Math.min(...lon) - pad), x1 = tx(Math.max(...lon) + pad)
  const y0 = ty(Math.max(...lat) + pad), y1 = ty(Math.min(...lat) - pad)
  const T = 256, W = (x1 - x0) * T, H = (y1 - y0) * T
  const tiles = []
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let y = Math.floor(y0); y <= Math.floor(y1); y++) tiles.push([x, y])
  const pc = ([a, o]) => [((tx(o) - x0) * T / W) * 100, ((ty(a) - y0) * T / H) * 100]
  const [sx, sy] = pc(STATION)
  return (
    <figure className="lm-map" style={{ aspectRatio: `${W} / ${H}` }}>
      <div className="lm-map__tiles" aria-hidden="true">
        {tiles.map(([x, y]) => (
          <img key={x + '-' + y} alt="" loading="lazy" src={`https://tile.openstreetmap.org/${Z}/${x}/${y}.png`}
            style={{ left: `${((x - x0) * T / W) * 100}%`, top: `${((y - y0) * T / H) * 100}%`, width: `${(T / W) * 100}%`, height: `${(T / H) * 100}%` }} />
        ))}
      </div>
      <span className="lm-pin lm-pin--station" style={{ left: `${sx}%`, top: `${sy}%` }}><b>역</b><em>묵호역</em></span>
      {places.map((p, i) => {
        const [x, y] = pc(p.pos), on = !!got[p.id], nx = p.id === nextId
        return (
          <span key={p.id} className={`lm-pin${on ? ' lm-pin--on' : ''}${nx ? ' lm-pin--next' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
            <b style={on ? { background: p.color, borderColor: p.color } : { borderColor: p.color, color: p.color }}>{i + 1}</b><em>{p.name.replace(' 스카이밸리', '')}</em>
          </span>
        )
      })}
      {here && (() => { const [hx, hy] = pc(here); return hx >= 0 && hx <= 100 && hy >= 0 && hy <= 100 ? <span className="lm-here" style={{ left: `${hx}%`, top: `${hy}%` }} aria-label="현재 위치" /> : null })()}
      <figcaption>지도 © OpenStreetMap 기여자</figcaption>
    </figure>
  )
}

// 묵호갈매에게 묻기: 번호 버튼으로 고르고, 답은 말풍선 한 줄과 장소 카드. 미리 정리한 안내라 인터넷 없이도 바로 뜸
const PICKS = [
  { id: 'near', label: '지금 가까운 곳' },
  { id: 'easy', label: '계단 적은 길' },
  { id: 'kid', label: '아이와 걷기 좋은 곳' },
  { id: 'dinner', label: '저녁 먹을 곳' },
  { id: 'night', label: '밤바다 보기' },
  { id: 'stay', label: '하룻밤 묵기' }
]
const WHY = {
  easy: ['light', '등대 주차장까지 택시로 올라가면 오르막 없이 골목을 내려와요.'],
  kid: ['light', '등대 주차장에서 시작하면 아이와 오르막 없이 걸어요.'],
  dinner: ['port', '묵호 가게는 일찍 닫는 편이라 저녁은 6시 전에 항구에서 먹어요.'],
  night: ['port', '해 진 뒤에는 묵호항 옆 해랑전망대에서 밤바다를 봐요. 21시까지 열어요.'],
  stay: ['stay', '묵호에서 하룻밤 묵으면 다음 날 아침 어달 해변 산책길을 알려 드려요.']
}
function route(text) {
  const t = text.replace(/\s/g, '')
  if (/밥|저녁|식당|회|먹/.test(t)) return 'dinner'
  if (/야경|밤|해랑/.test(t)) return 'night'
  if (/아이|애|유모차/.test(t)) return 'kid'
  if (/계단|오르막|힘들|다리/.test(t)) return 'easy'
  if (/숙소|잠|하룻밤|묵을/.test(t)) return 'stay'
  return 'near'
}
function reply(id, places, got) {
  const next = places.find((p) => !got[p.id]) || places[0]
  if (id === 'near') return { p: next, why: next.say }
  const [pid, why] = WHY[id]
  const p = places.find((x) => x.id === pid)
  if (got[p.id] && id !== 'night' && id !== 'dinner') return { p: next, why: `${short(p.name)} 도장은 이미 받았어요. 다음은 ${short(next.name)}예요.` }
  return { p, why }
}

const short = (n) => n.replace('도째비골 ', '')
const ART = '/images/character/galmae-main.png'
const Rows = ({ rows }) => <dl className="gx-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

// 오늘 묵호: 공식 운영 시간만 (출처 동해시 관광 누리집, 2026. 12. 17. 확인)
function today() {
  const d = new Date(), mon = d.getDay() === 1, h = d.getHours() + d.getMinutes() / 60
  const f = []
  if (mon) f.push(['스카이밸리 오늘 휴장', '월요일은 쉬어요. 등대와 논골담길부터 걸어요.', true])
  else f.push(['스카이밸리 표 16:30까지', h < 16.5 ? '겨울 운영 10:00~17:00. 해 지기 전에 먼저 다녀와요.' : '오늘 표 판매는 끝났어요. 내일 오전에 들러요.', h >= 15.5])
  f.push(['등대 전망대 17:00까지', '09:00~17:00, 연중무휴.', false])
  f.push(['해랑전망대 21:00까지', '묵호항에서 저녁을 먹고 밤바다를 봐요.', false])
  return f
}

export default function MukhoTrialPage() {
  const [params, setParams] = useSearchParams()
  const festival = params.get('mode') === 'festival'
  const admin = params.get('admin') === '1'
  const places = useMemo(() => (festival ? [...BASE, FEST] : BASE), [festival])
  const tabs = ['ask', 'today', 'stamp', 'map', 'me', 'survey']
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'ask'
  const go = (t) => { const n = new URLSearchParams(params); n.set('tab', t); setParams(n); setDrawer(false); window.scrollTo(0, 0) }
  const [s, setS] = useState(load)
  const [sheet, setSheet] = useState(null)
  const [last, setLast] = useState(null)
  const [toast, setToast] = useState(null)
  const [qi, setQi] = useState(0)
  const [here, setHere] = useState(null)
  const [chat, setChat] = useState([])
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState('')
  const [cat, setCat] = useState('추천')
  const [drawer, setDrawer] = useState(false)
  const [shared, setShared] = useState(false)
  const endRef = useRef(null)
  useEffect(() => {
    if (tab !== 'map' || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition((g) => setHere([g.coords.latitude, g.coords.longitude]), () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [tab])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)) }, [s])
  useEffect(() => { flush() }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }, [toast])
  useEffect(() => { if (tab === 'ask' && chat.length) endRef.current?.scrollIntoView({ block: 'end' }) }, [chat, busy, tab])

  const count = places.filter((p) => s.got[p.id]).length
  const open = count >= GOAL
  const all = count === places.length
  const next = places.find((p) => !s.got[p.id])
  const lastPlace = places.find((p) => p.id === last)
  const code = useMemo(() => `MH${String(Math.abs([...JSON.stringify(Object.keys(s.got).sort())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 10000).padStart(4, '0')}`, [s.got])
  const fromHere = (p) => walk(km(lastPlace ? lastPlace.pos : STATION, p.pos)).replace('걸어서 ', '')
  const kakao = (p) => `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.pos[0]},${p.pos[1]}`

  const take = (p) => {
    if (s.got[p.id]) return
    setS((v) => ({ ...v, got: { ...v.got, [p.id]: Date.now() } }))
    setLast(p.id); setSheet({ p, done: true })
  }
  const shareTrip = async () => {
    const text = `묵호 도장 여행. ${places.filter((p) => s.got[p.id]).map((p) => p.name).join(', ')}`
    try { if (navigator.share) await navigator.share({ title: '묵호 도장 여행', text, url: location.origin + '/mukho' }); else { await navigator.clipboard.writeText(text + ' ' + location.origin + '/mukho'); setShared(true); setToast('기록을 복사했어요') } } catch {}
  }
  const ask = (id, text) => {
    if (busy) return
    setChat((c) => [...c, { me: text }]); setBusy(true)
    setTimeout(() => { setChat((c) => [...c, { ans: reply(id, places, s.got) }]); setBusy(false) }, 700)
  }
  const state = busy ? '찾는 중' : all ? '묵호 도장 여행 완주' : sheet?.done ? `${short(sheet.p.name)} 도장 찍음` : `다음 도장 ${short(next.name)}`
  const items = [['ask', '묻기', MessageCircle], ['today', '오늘', Compass], ['stamp', '도장', Stamp], ['map', '지도', MapIcon], ['me', '나', CircleUser]]
  const cur = tab === 'survey' ? 'me' : tab

  const Bubble = ({ children, me }) => <div className={`gx-b${me ? ' gx-b--me' : ''}`}>{children}</div>
  const Options = ({ title }) => (
    <Bubble>
      <p>{title}</p>
      <ol className="gx-opts">
        {PICKS.map((o, i) => <li key={o.id}><button type="button" disabled={busy} onClick={() => ask(o.id, o.label)}><span>{i + 1}</span>{o.label}</button></li>)}
      </ol>
    </Bubble>
  )
  const PlaceCard = ({ p }) => (
    <article className="gx-place">
      <h3>{p.name}</h3>
      <p className="gx-place__sub">{p.find}</p>
      <div className="gx-place__body">
        <img src={p.img} alt={p.name} />
        <Rows rows={[['운영 시간', p.hours.split(',').slice(0, 2).join(',')], ['걷는 시간', fromHere(p)], ['도장', s.got[p.id] ? `${hhmm(s.got[p.id])} 받음` : p.stamp]]} />
      </div>
      <a className="gx-link" href={kakao(p)} target="_blank" rel="noreferrer">카카오맵에서 길찾기</a>
    </article>
  )
  const feed = today()
  const feedFor = { sky: feed[0], light: feed[1], port: feed[2] }
  const catOf = { sky: '볼 곳', light: '볼 곳', alley: '볼 곳', port: '먹을 곳', stay: '쉴 곳', fest: '볼 곳' }
  const order = ['sky', 'light', 'alley', 'port', 'stay', 'fest']
  const list = order.map((id) => places.find((p) => p.id === id)).filter(Boolean).filter((p) => cat === '추천' || catOf[p.id] === cat)

  return (
    <div className="gx">
      <Helmet><title>묵호 도장 여행 | 동해사이</title><meta name="theme-color" content="#0A1426" /></Helmet>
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

        <main className={`gx-main gx-main--${tab}`}>
          {tab === 'ask' && (
            <section className="gx-chat" aria-live="polite">
              <Bubble><p>묵호에 오셨군요. 저는 등대 모자를 쓴 갈매기 묵호갈매예요.</p></Bubble>
              {festival && <Bubble><p>무릉제 기간에는 동해웰빙레포츠타운 안내 부스에서도 도장을 받아요.</p></Bubble>}
              <Options title="어디부터 갈지 골라 주세요." />
              {chat.map((m, i) => m.me
                ? <Bubble key={i} me><p>{m.me}</p></Bubble>
                : (<div key={i} className="gx-turn">
                    <Bubble><p>{m.ans.why}</p></Bubble>
                    <PlaceCard p={m.ans.p} />
                    {!s.got[m.ans.p.id] && (
                      <Bubble><p>{short(m.ans.p.name)}에 도착하면 도장을 받아요.</p>
                        <button type="button" className="gx-decide" onClick={() => setSheet({ p: m.ans.p })}>{short(m.ans.p.name)} 도장 받기</button>
                      </Bubble>
                    )}
                    {i === chat.length - 1 && <Options title="다른 곳도 찾아 드릴까요." />}
                  </div>))}
              {busy && <div className="gx-b gx-typing" aria-label="찾는 중"><i /><i /><i /></div>}
              <div ref={endRef} />
            </section>
          )}

          {tab === 'today' && (<>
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
                      <div className="gx-row"><small>{s.got[p.id] ? `${hhmm(s.got[p.id])} 도장 받음` : p.hours.split(',')[0]}</small><a className="gx-mini" href={kakao(p)} target="_blank" rel="noreferrer">가기</a></div>
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="gx-sec">묵호 1박 코스</p>
            <ol className="gx-group gx-course">
              {NIGHT.map(([t, h, p]) => <li key={t + h}><b>{t}</b><div><h3>{h}</h3><p>{p}</p></div></li>)}
            </ol>
          </>)}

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

          {tab === 'map' && (<>
            <h1 className="gx-title">지도</h1>
            <div className="gx-mapwrap"><MukhoMap places={places} got={s.got} nextId={next?.id} here={here} /></div>
            <ul className="gx-list">
              {places.map((p, i) => (
                <li key={p.id} onClick={() => setSheet({ p })}>
                  <span className={`gx-num${s.got[p.id] ? ' gx-num--on' : ''}`} style={{ '--c': p.color }}>{i + 1}</span>
                  <div>
                    <h3>{p.name}</h3>
                    <p>{s.got[p.id] ? `${hhmm(s.got[p.id])} 도장 받음` : `${i ? '앞 장소에서' : '묵호역에서'} ${walk(km(i ? places[i - 1].pos : STATION, p.pos))}`}</p>
                    <div className="gx-row"><small>{p.hint}</small><a className="gx-mini" href={kakao(p)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>가기</a></div>
                  </div>
                </li>
              ))}
            </ul>
          </>)}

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
              {admin && <li><button type="button" onClick={() => { const b = new Blob(['\ufeff' + exportCsv()], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mukho_survey.csv'; a.click() }}><span className="gx-sq" style={{ '--c': '#0A7A5A' }}><Download /></span>운영자 설문 내려받기, {queueSize()}건<ChevronRight /></button></li>}
            </ul>
            <p className="gx-foot">캐릭터 묵호갈매 제작 로캐모아, 문의 ekjjodia@naver.com</p>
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
          {tab === 'ask' && (
            <form className="gx-glass gx-input" onSubmit={(e) => { e.preventDefault(); const v = draft.trim(); if (!v) return; setDraft(''); ask(route(v), v) }}>
              <button type="button" className="gx-plain" aria-label="번호로 고르기" onClick={() => endRef.current?.scrollIntoView({ block: 'end' })}><Plus /></button>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="묵호갈매에게 묻기" aria-label="묵호갈매에게 묻기" />
              <button type="submit" className="gx-send" aria-label="보내기" disabled={!draft.trim()}><ArrowUp /></button>
            </form>
          )}
          <nav className="gx-glass gx-tabs" aria-label="묵호 도장 여행">
            {items.map(([id, label, Icon]) => (
              <button key={id} type="button" aria-label={label} aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" /></button>
            ))}
          </nav>
        </div>
        {toast && <div className="gx-toast" role="status">{toast}</div>}
      </div>

      {drawer && (
        <div className="gx-scrim" onClick={() => setDrawer(false)}>
          <aside className="gx-drawer" onClick={(e) => e.stopPropagation()} aria-label="메뉴">
            <h2>동해사이</h2>
            <p className="gx-sec">탭</p>
            {items.map(([id, label, Icon]) => <button key={id} type="button" aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" />{label}</button>)}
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
