import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Stamp, Map as MapIcon, MessageSquare, Sun, Check } from 'lucide-react'
import { SurveyQuestion } from '../components/ds'
import '../styles/local-ds.css'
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

// 묵호갈매에게 묻기: 선택 칩을 먼저 고르고, 답은 장소 카드 하나. 미리 정리한 안내라 바로 뜸
const ASK = [
  { id: 'who', q: '누구와 왔어요', opts: ['혼자', '친구', '가족', '연인'] },
  { id: 'time', q: '묵호에 얼마나 있어요', opts: ['2시간', '반나절', '하룻밤'] },
  { id: 'want', q: '지금 가고 싶은 곳', opts: ['바다 전망', '저녁 식사', '야경', '쉴 곳'] }
]
function answer(a, got) {
  const pick = (id) => BASE.find((p) => p.id === id)
  let p
  if (a.want === '저녁 식사' || a.want === '야경') p = pick('port')
  else if (a.want === '쉴 곳') p = a.time === '하룻밤' ? pick('stay') : pick('alley')
  else p = a.who === '가족' || a.time === '2시간' ? pick('light') : pick('sky')
  if (got[p.id]) { const q = BASE.find((x) => !got[x.id]); if (q) return { p: q, why: q.say } }
  const why = {
    port: a.want === '야경' ? '해 진 뒤에는 묵호항 옆 해랑전망대에서 밤바다를 볼 수 있어요.' : '묵호 가게는 일찍 닫는 편이라 저녁은 6시 전에 항구에서 먹어요.',
    light: a.who === '가족' ? '등대 주차장까지 택시로 올라가면 아이와 오르막 없이 시작해요.' : '등대에서 시작해 골목을 내려오면 오르막 없이 묵호를 둘러봐요.',
    sky: '스카이워크 끝에서 발아래 바다를 볼 수 있어요.',
    alley: '경사와 계단이 많은 골목이라 바람의 언덕에서 쉬어 가요.',
    stay: '묵호에서 하룻밤 묵으면 다음 날 아침 어달 해변 산책을 안내해요.'
  }[p.id] || p.say
  return { p, why }
}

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

const short = (n) => n.replace('도째비골 ', '')
const Face = ({ src = '/images/character/galmae-main.png' }) => <span className="dds-face"><img src={src} alt="" /></span>
const Kv = ({ rows }) => <dl className="dds-kv">{rows.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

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
  const tabs = ['stamp', 'map', 'ask', 'today', 'survey']
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'stamp'
  const go = (t) => { const n = new URLSearchParams(params); n.set('tab', t); setParams(n); window.scrollTo(0, 0) }
  const [s, setS] = useState(load)
  const [sheet, setSheet] = useState(null)
  const [last, setLast] = useState(null)
  const [toast, setToast] = useState(null)
  const [qi, setQi] = useState(0)
  const [here, setHere] = useState(null)
  const [ask, setAsk] = useState({})
  const [claim, setClaim] = useState(false)
  const [shared, setShared] = useState(false)
  useEffect(() => {
    if (tab !== 'map' || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition((g) => setHere([g.coords.latitude, g.coords.longitude]), () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [tab])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)) }, [s])
  useEffect(() => { flush() }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }, [toast])

  const count = places.filter((p) => s.got[p.id]).length
  const open = count >= GOAL
  const all = count === places.length
  const next = places.find((p) => !s.got[p.id])
  const lastPlace = places.find((p) => p.id === last)
  const code = useMemo(() => `MH${String(Math.abs([...JSON.stringify(Object.keys(s.got).sort())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 10000).padStart(4, '0')}`, [s.got])
  const from = lastPlace || null
  const fromHere = (p) => walk(km(from ? from.pos : STATION, p.pos))
  const route = (p) => `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.pos[0]},${p.pos[1]}`

  const take = (p) => {
    if (s.got[p.id]) return
    setS((v) => ({ ...v, got: { ...v.got, [p.id]: Date.now() } }))
    setLast(p.id); setSheet(null); setToast(`${short(p.name)} 도장을 찍었어요`)
  }
  const shareTrip = async () => {
    const text = `묵호 도장 여행 완주. ${places.filter((p) => s.got[p.id]).map((p) => p.name).join(', ')}`
    try { if (navigator.share) await navigator.share({ title: '묵호 도장 여행', text, url: location.origin + '/mukho' }); else { await navigator.clipboard.writeText(text + ' ' + location.origin + '/mukho'); setShared(true) } } catch {}
  }
  const hero = all ? (s.claimed ? '수령 자리에서 코드를 보여 주세요' : '보상 받을 차례예요') : next.id === 'sky' && new Date().getDay() !== 1 ? '오늘 묵호, 해 지기 전에 스카이밸리부터' : `다음은 ${short(next.name)}`
  const state = all ? '완주' : `다음 도장 ${short(next.name)}`
  const items = [['stamp', '도장', Stamp], ['map', '지도', MapIcon], ['ask', '묻기', MessageSquare], ['today', '오늘 묵호', Sun]]

  const Head = ({ sub, children }) => (
    <header className="dds-head">
      <div className="dds-who"><Face /><div><b>묵호갈매</b><span>{sub || state}</span></div></div>
      {children}
    </header>
  )
  const Prog = () => (<>
    <div className="dds-prog"><span>{festival ? '묵호 도장 여행, 무릉제 기간' : '묵호 도장 여행'}</span><span>{count}/{places.length}</span></div>
    <div className="dds-bar" role="progressbar" aria-valuemin={0} aria-valuemax={places.length} aria-valuenow={count}><i style={{ width: `${(count / places.length) * 100}%` }} /></div>
  </>)
  const askDone = ASK.every((x) => ask[x.id])
  const res = askDone ? answer(ask, s.got) : null

  return (
    <div className="lm dds" data-theme="donghae">
      <Helmet><title>묵호 도장 여행 | 동해사이</title></Helmet>
      <div className="dds-shell">
        {tab === 'stamp' && (<>
          <Head><h1 className="dds-hero">{hero}</h1><Prog /></Head>
          <main className="dds-body">
            {all && (
              <section className="dds-done" aria-label="완주">
                <Face src="/images/character/galmae-v3.png" />
                <h3>묵호 도장 여행 완주</h3>
                <p>{short(places[0].name)}에서 {short(places[places.length - 1].name)}까지</p>
              </section>
            )}
            {!all && next && (
              <article className="dds-card">
                <span className="dds-tag">다음 장소</span>
                <img className="dds-photo" src={next.img} alt={next.name} />
                <h3>{next.name}</h3>
                <p>{next.find}</p>
                <Kv rows={[['걷는 시간', fromHere(next).replace('걸어서 ', '')], ['운영 시간', next.hours.split(',')[0]]]} />
                <div className="dds-btns">
                  <button type="button" className="dds-btn dds-btn--sec" onClick={() => setSheet(next)}>도장 받기</button>
                  <a className="dds-btn dds-btn--pri" href={route(next)} target="_blank" rel="noreferrer">길찾기</a>
                </div>
              </article>
            )}
            <h2 className="dds-scr">도장 판</h2>
            <div className="dds-grid">
              {places.map((p) => {
                const t = s.got[p.id]
                return (
                  <button key={p.id} type="button" className={`dds-st${t ? ' dds-st--on' : ''}${p.id === last ? ' dds-st--new' : ''}`} style={{ '--stc': p.color }} aria-label={`${p.name} 도장${t ? ' 받음' : ''}`} onClick={() => setSheet(p)}>
                    {t ? <><img src={p.art} alt="" /><span>{short(p.name)}</span></> : <>{short(p.name)}<small>도장 전</small></>}
                  </button>
                )
              })}
            </div>
            <span className="dds-off">인터넷 없이도 도장 저장</span>
            {s.claimed
              ? <article className="dds-card"><h3>묵호갈매 스티커</h3><p>수령 자리에서 이 코드를 보여 주세요.</p><div className="dds-code" style={{ textAlign: 'center' }}>{code}</div><Kv rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00']]} /></article>
              : <div className="dds-btns dds-btns--flat"><button type="button" className="dds-btn dds-btn--pri" disabled={!open} onClick={() => setClaim(true)}>{open ? '보상 받기' : '도장을 더 모으면 보상이 열려요'}</button></div>}
            {(all || s.claimed) && (
              <div className="dds-btns dds-btns--flat">
                <button type="button" className="dds-btn dds-btn--sec" onClick={() => go('survey')}>{s.sent ? '설문 완료' : '설문하기'}</button>
                <button type="button" className="dds-btn dds-btn--pri" onClick={shareTrip}>{shared ? '기록을 복사했어요' : '공유하기'}</button>
              </div>
            )}
          </main>
        </>)}

        {tab === 'ask' && (<>
          <Head sub={askDone ? '추천을 골랐어요' : '길 찾는 중'} />
          <main className="dds-body">
            <h1 className="dds-scr">어디로 갈까요</h1>
            {ASK.map((x) => (
              <section key={x.id} aria-label={x.q}>
                <p className="dds-q">{x.q}</p>
                <div className="dds-chips" style={{ marginTop: 8 }}>
                  {x.opts.map((o) => <button key={o} type="button" className="dds-chip" aria-pressed={ask[x.id] === o} onClick={() => setAsk((v) => ({ ...v, [x.id]: o }))}>{o}</button>)}
                </div>
              </section>
            ))}
            <div className="dds-card" aria-live="polite">
              {[['누구와 왔는지', 'who'], ['머무는 시간', 'time'], ['가고 싶은 곳', 'want']].map(([l, id]) => (
                <div key={id} className="dds-step"><span className={`dds-dot${ask[id] ? '' : ' dds-dot--wait'}`}>{ask[id] && <Check strokeWidth={3} />}</span>{l}{ask[id] ? `: ${ask[id]}` : ''}</div>
              ))}
            </div>
            {res && (
              <article className="dds-card">
                <span className="dds-tag">묵호갈매 추천</span>
                <img className="dds-photo" src={res.p.img} alt={res.p.name} />
                <h3>{res.p.name}</h3>
                <p>{res.why}</p>
                <Kv rows={[['걷는 시간', fromHere(res.p).replace('걸어서 ', '')], ['운영 시간', res.p.hours.split(',')[0]]]} />
                <div className="dds-btns">
                  <button type="button" className="dds-btn dds-btn--sec" onClick={() => setAsk({})}>다시 고르기</button>
                  <a className="dds-btn dds-btn--pri" href={route(res.p)} target="_blank" rel="noreferrer">길찾기</a>
                </div>
              </article>
            )}
          </main>
        </>)}

        {tab === 'map' && (<>
          <Head><Prog /></Head>
          <main className="dds-body">
            <h1 className="dds-scr">묵호 지도</h1>
            <MukhoMap places={places} got={s.got} nextId={next?.id} here={here} />
            {places.map((p, i) => (
              <button key={p.id} type="button" className="dds-card" onClick={() => setSheet(p)} style={{ cursor: 'pointer' }}>
                <h3>{i + 1}. {p.name}</h3>
                <p>{s.got[p.id] ? `${hhmm(s.got[p.id])} 도장 받음` : `${i ? '앞 장소에서' : '묵호역에서'} ${walk(km(i ? places[i - 1].pos : STATION, p.pos))}`}</p>
              </button>
            ))}
          </main>
        </>)}

        {tab === 'today' && (<>
          <Head><h1 className="dds-hero">오늘 묵호</h1></Head>
          <main className="dds-body">
            {today().map(([h, p, warn]) => <article key={h} className={`dds-card${warn ? ' dds-card--warn' : ''}`}><h3>{h}</h3><p>{p}</p></article>)}
            <h2 className="dds-scr">묵호 1박 코스</h2>
            <div className="dds-card">
              {NIGHT.map(([t, h, p]) => (
                <div key={t + h} className="dds-time" style={{ padding: '8px 0' }}><b>{t}</b><div><h3>{h}</h3><p>{p}</p></div></div>
              ))}
            </div>
            <div className="dds-btns dds-btns--flat"><button type="button" className="dds-btn dds-btn--pri" onClick={() => go('map')}>지도에서 코스 보기</button></div>
          </main>
        </>)}

        {tab === 'survey' && (<>
          <Head sub={s.sent ? '설문 완료' : '설문'} />
          <main className="dds-body">
            {s.sent ? <article className="dds-card"><h3>고마워요</h3><p>묵호에서 또 만나요.</p></article> : (<>
              <h1 className="dds-scr">묵호 도장 여행 설문</h1>
              <div className="dds-qstep" aria-label="설문 진행"><span>{qi + 1}/{QUESTIONS.length}</span><div className="dds-bar"><i style={{ width: `${((qi + 1) / QUESTIONS.length) * 100}%` }} /></div></div>
              <SurveyQuestion key={QUESTIONS[qi].id} no={qi + 1} q={QUESTIONS[qi]} value={s.answers[QUESTIONS[qi].id]}
                onChange={(v) => { setS((x) => ({ ...x, answers: { ...x.answers, [QUESTIONS[qi].id]: v } })); if (qi < QUESTIONS.length - 1) setTimeout(() => setQi((n) => Math.min(n + 1, QUESTIONS.length - 1)), 220) }} />
              <div className="dds-btns dds-btns--flat">
                <button type="button" className="dds-btn dds-btn--sec" disabled={qi === 0} onClick={() => setQi((n) => n - 1)}>이전</button>
                {qi < QUESTIONS.length - 1
                  ? <button type="button" className="dds-btn dds-btn--pri" disabled={!s.answers[QUESTIONS[qi].id]} onClick={() => setQi((n) => n + 1)}>다음</button>
                  : <button type="button" className="dds-btn dds-btn--pri" disabled={!QUESTIONS.every((q) => s.answers[q.id])}
                    onClick={async () => { await submitSurvey({ ...s.answers, stamps: count, festival }); setS((x) => ({ ...x, sent: true })) }}>제출</button>}
              </div>
            </>)}
          </main>
        </>)}

        {admin && (
          <section className="dds-body" aria-label="운영자">
            <div className="dds-card"><h3>운영자</h3><p>이 기기에 쌓인 설문 {queueSize()}건</p>
              <div className="dds-btns"><button type="button" className="dds-btn dds-btn--sec" onClick={() => { const b = new Blob(['\ufeff' + exportCsv()], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mukho_survey.csv'; a.click() }}>CSV 내려받기</button></div>
            </div>
          </section>
        )}
        <p className="dds-foot" style={{ padding: '0 20px' }}>캐릭터 묵호갈매 제작 로캐모아, 문의 ekjjodia@naver.com</p>

        <nav className="dds-tabs" aria-label="묵호 도장 여행">
          {items.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon aria-hidden="true" />{label}</button>
          ))}
        </nav>
        {toast && <div className="dds-toast" role="status">{toast}</div>}
      </div>

      {sheet && (
        <div className="dds-scrim" onClick={() => setSheet(null)}>
          <div className="dds-sheet" role="dialog" aria-modal="true" aria-label={`${sheet.name} 도장`} onClick={(e) => e.stopPropagation()}>
            <div className="dds-grab" />
            <div className="dds-who"><Face src={sheet.art} /><div><b>{sheet.name}</b><span>{s.got[sheet.id] ? `${hhmm(s.got[sheet.id])} 도장 받음` : sheet.stamp}</span></div></div>
            <img className="dds-photo" style={{ margin: 0 }} src={sheet.img} alt={sheet.name} />
            <div className="dds-card" style={{ padding: '4px 16px 16px' }}><Kv rows={[['찾는 곳', sheet.find], ['운영 시간', sheet.hours]]} /></div>
            <div className="dds-btns dds-btns--flat">
              {s.got[sheet.id]
                ? <button type="button" className="dds-btn dds-btn--sec" onClick={() => setSheet(null)}>닫기</button>
                : <><a className="dds-btn dds-btn--sec" href={route(sheet)} target="_blank" rel="noreferrer">길찾기</a><button type="button" className="dds-btn dds-btn--pri" onClick={() => take(sheet)}>도장 받기</button></>}
            </div>
          </div>
        </div>
      )}

      {claim && (
        <div className="dds-scrim" onClick={() => setClaim(false)}>
          <div className="dds-sheet" role="dialog" aria-modal="true" aria-label="보상 받기" onClick={(e) => e.stopPropagation()}>
            <div className="dds-grab" />
            <div className="dds-who"><Face /><div><b>도장을 스티커로 바꿀까요</b><span>바꾸면 되돌릴 수 없어요</span></div></div>
            <div className="dds-card"><h3>묵호갈매 스티커</h3><Kv rows={[['수령 자리', '스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00'], ['바꾸는 도장', '도장 판 전체']]} /></div>
            <div className="dds-btns dds-btns--flat">
              <button type="button" className="dds-btn dds-btn--sec" onClick={() => setClaim(false)}>나중에</button>
              <button type="button" className="dds-btn dds-btn--pri" onClick={() => { setS((x) => ({ ...x, claimed: Date.now() })); setClaim(false) }}>바꾸기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
