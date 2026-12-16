import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Stamp, Map as MapIcon, Moon, Gift, ClipboardList } from 'lucide-react'
import { TopBar, TabBar, Button, GullBubble, StampCard, NextCard, PlaceCard, Sheet, RewardCard, SurveyQuestion, NightCard } from '../components/ds'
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

// 묵호갈매에게 묻기: 선택 양식 먼저, 답은 장소 카드 하나. 미리 정리한 안내라 바로 뜸
const ASK = [
  { id: 'who', q: '누구와 왔어요', opts: ['혼자', '친구', '가족', '연인'] },
  { id: 'time', q: '묵호에 얼마나 있어요', opts: ['2시간', '반나절', '하룻밤'] },
  { id: 'want', q: '지금 가장 궁금한 곳', opts: ['바다 전망', '저녁 식사', '야경', '쉴 곳'] }
]
function answer(a, got) {
  const pick = (id) => BASE.find((p) => p.id === id)
  let p
  if (a.want === '저녁 식사') p = pick('port')
  else if (a.want === '야경') p = pick('port')
  else if (a.want === '쉴 곳') p = a.time === '하룻밤' ? pick('stay') : pick('alley')
  else p = a.who === '가족' || a.time === '2시간' ? pick('light') : pick('sky')
  if (got[p.id]) p = BASE.find((x) => !got[x.id]) || p
  const why = {
    port: a.want === '야경' ? '해 진 뒤에는 묵호항 옆 해랑전망대가 밤 9시까지 열려 밤바다를 볼 수 있어요.' : '묵호 가게는 일찍 닫는 편이라 저녁은 6시 전에 항구에서 먹는 편이 좋아요.',
    light: a.who === '가족' ? '등대 주차장까지 택시로 올라가면 아이와 오르막 없이 시작해요. 등대 앞 마당이 넓어 쉬어 가기 좋아요.' : '등대에서 시작해 골목을 내려오면 오르막 없이 묵호를 다 볼 수 있어요.',
    sky: '스카이워크 끝에서 발아래 바다를 볼 수 있어요. 겨울에는 표를 16시 30분까지 팔아요.',
    alley: '경사와 계단이 많은 골목이에요. 중간 바람의 언덕에서 쉬어 가요.',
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

export default function MukhoTrialPage() {
  const [params, setParams] = useSearchParams()
  const festival = params.get('mode') === 'festival'
  const admin = params.get('admin') === '1'
  const places = useMemo(() => (festival ? [...BASE, FEST] : BASE), [festival])
  const tabs = ['stamp', 'map', 'night', 'reward', 'survey']
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'stamp'
  const go = (t) => { const n = new URLSearchParams(params); n.set('tab', t); setParams(n); window.scrollTo(0, 0) }
  const [s, setS] = useState(load)
  const [sheet, setSheet] = useState(null)
  const [last, setLast] = useState(null)
  const [qi, setQi] = useState(0)
  const [here, setHere] = useState(null)
  const [ask, setAsk] = useState(null)
  const [shared, setShared] = useState(false)
  useEffect(() => {
    if (tab !== 'map' || !navigator.geolocation) return
    const id = navigator.geolocation.watchPosition((g) => setHere([g.coords.latitude, g.coords.longitude]), () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    return () => navigator.geolocation.clearWatch(id)
  }, [tab])
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)) }, [s])
  useEffect(() => { flush() }, [])

  const count = places.filter((p) => s.got[p.id]).length
  const open = count >= GOAL
  const next = places.find((p) => !s.got[p.id])
  const lastPlace = places.find((p) => p.id === last)
  const code = useMemo(() => `MH${String(Math.abs([...JSON.stringify(Object.keys(s.got).sort())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 10000).padStart(4, '0')}`, [s.got])

  const take = (p) => {
    if (s.got[p.id]) { setSheet(p); return }
    setS((v) => ({ ...v, got: { ...v.got, [p.id]: Date.now() } }))
    setLast(p.id)
    setSheet(null)
  }
  const shareTrip = async () => {
    const text = `묵호 도장 여행 ${count}곳 완주. ${places.filter((p) => s.got[p.id]).map((p) => p.name).join(', ')}`
    try { if (navigator.share) await navigator.share({ title: '묵호 도장 여행', text, url: location.origin + '/mukho' }); else { await navigator.clipboard.writeText(text + ' ' + location.origin + '/mukho'); setShared(true) } } catch {}
  }
  const fromHere = next ? walk(km(lastPlace ? lastPlace.pos : STATION, next.pos)) : null
  const route = (p) => `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.pos[0]},${p.pos[1]}`

  const items = [
    { id: 'stamp', label: '도장', Icon: Stamp },
    { id: 'map', label: '지도', Icon: MapIcon },
    { id: 'night', label: '1박 코스', Icon: Moon },
    { id: 'reward', label: '보상', Icon: Gift, dot: open && !s.sent },
    { id: 'survey', label: '설문', Icon: ClipboardList }
  ]

  return (
    <div className="lm">
      <Helmet><title>묵호 도장 여행 | 동해사이</title></Helmet>
      <div className="lm-shell">
        <TopBar title="묵호 도장 여행" sub={`${count} / ${places.length}`} mode={festival ? '무릉제 기간' : null} />
        <main className="lm-main">
          {tab === 'stamp' && (<>
            <GullBubble img={count >= GOAL ? '/images/character/galmae-v3.png' : '/images/character/galmae-main.png'}>
              {lastPlace ? `${lastPlace.stamp} 받았어요. ` : ''}
              {next ? next.say : '도장을 모두 모았어요. 보상을 받아 가요.'}
            </GullBubble>
            <button type="button" className="lm-ask" onClick={() => setAsk({})}><img src="/images/character/galmae-main.png" alt="" /><span>묵호갈매에게 묻기</span></button>
            <StampCard count={count} total={places.length} goal={GOAL} open={open} sent={s.sent} onReward={() => go('reward')}>
              {places.map((p) => {
                const t = s.got[p.id]
                return (
                  <button key={p.id} type="button" className={`lm-slot${t ? ' lm-slot--on' : ''}`} style={{ '--c': p.color }} aria-pressed={!!t} aria-label={`${p.name} 도장${t ? ' 받음' : ''}`} onClick={() => setSheet(p)}>
                    {t ? <><img src={p.art} alt="" /><small><span>{p.name.replace(' 스카이밸리', '')}</span><span>{hhmm(t)}</span></small></>
                      : <><span className="lm-slot__name">{p.name.replace(' 스카이밸리', '')}</span><span className="lm-slot__hint">{p.hint}</span></>}
                  </button>
                )
              })}
            </StampCard>
            {next && <NextCard img={next.img} name={next.name} time={fromHere} from={lastPlace ? lastPlace.name : '묵호역'} color={next.color} href={route(next)} onStamp={() => setSheet(next)} />}
          </>)}

          {tab === 'map' && (<>
            <GullBubble>{next ? `${next.name}${/[가-힣]/.test(next.name.slice(-1)) && (next.name.slice(-1).charCodeAt(0) - 0xAC00) % 28 && (next.name.slice(-1).charCodeAt(0) - 0xAC00) % 28 !== 8 ? '으로' : '로'} 가요. 노란 테두리 번호가 다음 장소예요.` : '모든 장소를 다녀왔어요.'}</GullBubble>
            <MukhoMap places={places} got={s.got} nextId={next?.id} here={here} />
            <div style={{ display: 'grid', gap: 12 }}>
              {places.map((p, i) => {
                const prev = i ? places[i - 1].pos : STATION
                return <PlaceCard key={p.id} img={p.img} title={`${i + 1}. ${p.name}`} desc={`${i ? '앞 장소에서' : '묵호역에서'} ${walk(km(prev, p.pos))}`} on={!!s.got[p.id]} badge={s.got[p.id] ? hhmm(s.got[p.id]) : '도장 전'} onClick={() => setSheet(p)} />
              })}
            </div>
          </>)}

          {tab === 'night' && (<>
            <GullBubble night img="/images/character/galmae-v4.png">당일로 돌아가기엔 묵호의 밤이 아까워요. 오후에 와서 다음 날 아침까지 걸어 봐요.</GullBubble>
            <section className="lm-nightlist" aria-label="묵호 1박 코스">
              <h2 className="lm-h2">묵호 1박 코스</h2>
              {NIGHT.map(([t, h, p, img], i) => <NightCard key={t + h} time={t} title={h} desc={p} img={img} dark={i >= 5 || t === '08:00' ? (t === '08:00' ? 'morning' : 'night') : 'day'} />)}
            </section>
            <Button variant="primary" onClick={() => go('map')}>지도에서 코스 보기</Button>
          </>)}

          {tab === 'reward' && (<>
            <GullBubble img={open ? '/images/character/galmae-v3.png' : '/images/character/galmae-main.png'}>
              {open ? '완주 축하해요. 수령 자리에서 이 화면과 코드를 보여 주세요.' : `도장 ${GOAL}개부터 보상이 열려요. 지금 ${count}개예요.`}
            </GullBubble>
            <RewardCard img="/images/goods-locamoa/sticker.jpg" title="묵호갈매 스티커" code={open ? code : null} locked={!open}
              rows={[['수령 자리', '도째비골 스카이밸리 매표소 앞'], ['운영 시간', '시범 운영일 13:00~18:00'], ['조건', `도장 ${GOAL}개와 설문`]]} />
            {open && <Button variant="ghost" onClick={shareTrip}>{shared ? '기록을 복사했어요' : '완주 기록 공유'}</Button>}
            {open && <Button variant="accent" onClick={() => go('survey')}>{s.sent ? '설문 완료' : '설문하고 받기'}</Button>}
          </>)}

          {tab === 'survey' && (s.sent
            ? <GullBubble img="/images/character/galmae-v3.png">고마워요. 묵호에서 또 만나요.</GullBubble>
            : (<>
              <GullBubble>이름은 묻지 않아요. 한 화면에 한 문항씩 골라 주세요.</GullBubble>
              <div className="lm-qstep" aria-label="설문 진행"><span>{qi + 1} / {QUESTIONS.length}</span><b><i style={{ width: `${((qi + 1) / QUESTIONS.length) * 100}%`, height: '100%' }} /></b></div>
              <SurveyQuestion key={QUESTIONS[qi].id} no={qi + 1} q={QUESTIONS[qi]} value={s.answers[QUESTIONS[qi].id]}
                onChange={(v) => { setS((x) => ({ ...x, answers: { ...x.answers, [QUESTIONS[qi].id]: v } })); if (qi < QUESTIONS.length - 1) setTimeout(() => setQi((n) => Math.min(n + 1, QUESTIONS.length - 1)), 220) }} />
              <div className="lm-qnav">
                <Button variant="ghost" disabled={qi === 0} onClick={() => setQi((n) => n - 1)}>이전</Button>
                {qi < QUESTIONS.length - 1
                  ? <Button variant="primary" disabled={!s.answers[QUESTIONS[qi].id]} onClick={() => setQi((n) => n + 1)}>다음</Button>
                  : <Button variant="accent" disabled={!QUESTIONS.every((q) => s.answers[q.id])}
                    onClick={async () => { await submitSurvey({ ...s.answers, stamps: count, festival }); setS((x) => ({ ...x, sent: true })) }}>제출</Button>}
              </div>
            </>))}

          {admin && (
            <section className="lm-q" aria-label="운영자">
              <h2 className="lm-h2">운영자</h2>
              <p style={{ margin: 0 }}>이 기기에 쌓인 설문 {queueSize()}건</p>
              <Button variant="ghost" onClick={() => { const b = new Blob(['\ufeff' + exportCsv()], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mukho_survey.csv'; a.click() }}>CSV 내려받기</Button>
            </section>
          )}

          <p className="lm-foot">캐릭터 묵호갈매 제작 로캐모아<br />문의 ekjjodia@naver.com</p>
        </main>
        <TabBar items={items} current={tab} onChange={go} />
      </div>

      <Sheet open={!!ask} onClose={() => setAsk(null)} label="묵호갈매에게 묻기">
        {ask && (() => {
          const step = ASK.find((x) => !ask[x.id])
          if (step) return (<>
            <div className="lm-askhead"><img src="/images/character/galmae-main.png" alt="" /><b>{step.q}</b><span>{ASK.indexOf(step) + 1} / {ASK.length}</span></div>
            <div className="lm-chips">{step.opts.map((o) => <button key={o} type="button" className="lm-chip" onClick={() => setAsk((v) => ({ ...v, [step.id]: o }))}>{o}</button>)}</div>
          </>)
          const { p, why } = answer(ask, s.got)
          return (<>
            <div className="lm-askhead"><img src={p.art} alt="" /><b>{p.name}</b><span className="lm-tag">묵호갈매 추천</span></div>
            <img src={p.img} alt={p.name} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 16 }} />
            <p className="lm-askwhy">{why}</p>
            <p className="lm-askmeta">{lastPlace ? lastPlace.name : '묵호역'}에서 {walk(km(lastPlace ? lastPlace.pos : STATION, p.pos))}<br />{p.hours}</p>
            <a className="lm-btn lm-btn--primary" href={route(p)} target="_blank" rel="noreferrer">길찾기</a>
            <Button variant="ghost" onClick={() => setAsk({})}>다시 고르기</Button>
          </>)
        })()}
      </Sheet>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} label={sheet ? `${sheet.name} 도장` : ''}>
        {sheet && (<>
          <div className="lm-sheet__stamp" style={{ '--c': sheet.color }}><img src={sheet.art} alt="" /><span>{sheet.stamp}</span></div>
          <img src={sheet.img} alt={sheet.name} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 16 }} />
          <h2 className="lm-h2">{sheet.name}</h2>
          <p style={{ margin: 0, fontWeight: 600, color: 'var(--ink-600)' }}>찾는 곳 {sheet.find}</p>
          {s.got[sheet.id]
            ? <Button variant="ghost" onClick={() => setSheet(null)}>{hhmm(s.got[sheet.id])}에 받은 도장</Button>
            : <><Button variant="accent" onClick={() => take(sheet)}>도장 받기</Button><a className="lm-btn lm-btn--ghost" href={route(sheet)} target="_blank" rel="noreferrer">길찾기</a></>}
        </>)}
      </Sheet>
    </div>
  )
}
