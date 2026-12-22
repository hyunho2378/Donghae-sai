// 묵호권 도장 장소. 좌표 출처 OpenStreetMap(2026. 12. 16. 조회), 스카이밸리와 숙소는 대략값
export const BASE = [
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
export const FEST = { id: 'fest', name: '무릉제 행사장', stamp: '무릉제 도장', color: '#6B2FB3', art: '/images/character/galmae-v3.png', hint: '안내 부스', img: '/images/character/galmae-v3.png', pos: [37.5160, 129.1030],
  find: '동해웰빙레포츠타운 안내 부스', say: '무릉제 행렬을 보고 오셨어요? 행사장 도장도 꼭 받아 가요.', hours: '축제 기간 행사장 운영 시간' }

export const GOAL = 3
export const KEY = 'locamoa-mukho-trial-v2'
export const STATION = [37.5461, 129.1075]
export const QUESTIONS = [
  { id: 'q1', text: '묵호갈매가 묵호와 어울린다고 느끼시나요', type: 'scale' },
  { id: 'q2', text: '다음 장소 안내를 보고 실제로 다음 장소에 가셨나요', type: 'choice', options: ['예', '아니요'] },
  { id: 'q3', text: '오늘 동해에서 하룻밤 묵을 계획이 있으신가요', type: 'choice', options: ['예', '아니요', '고민 중'] },
  { id: 'q4', text: '저녁과 아침 코스 안내가 숙박 결정에 도움이 되었나요', type: 'scale' },
  { id: 'q5', text: '완주 보상으로 받고 싶은 굿즈를 골라 주세요', type: 'choice', options: ['아크릴 키링', '엽서', '스티커', '아크릴 스탠드', '냉장고 자석', '인형 키링'] },
  { id: 'q6', text: '묵호를 다시 찾을 의향이 있으신가요', type: 'scale' }
]
export const NIGHT = [
  ['14:30', '묵호역 도착', '짐은 숙소에 먼저 맡기고 택시로 등대 주차장까지 올라가요.', '/images/regions/mukho.jpg'],
  ['15:00', '묵호등대', '전망대는 17시에 닫아요. 먼저 올라가 바다를 내려다봐요.', '/images/places/mukho-lighthouse.jpg'],
  ['15:30', '도째비골 스카이밸리', '겨울에는 표를 16시 30분까지 팔아요. 월요일은 쉬어요.', '/images/places/dokkaebi-skyvalley.jpg'],
  ['16:30', '논골담길', '골목을 따라 내려오며 골목 도장을 받아요.', '/images/places/nongol-damgil.jpg'],
  ['17:30', '묵호항 저녁', '가게가 일찍 닫는 편이라 저녁은 이르게 먹어요.', '/images/places/mukho-port.jpg'],
  ['19:00', '해랑전망대 야경', '밤 9시까지 열어요. 바다 위 다리에서 불 켜진 등대를 봐요.', '/images/places/mukho-lighthouse.jpg'],
  ['08:00', '어달 해변 산책', '다음 날 아침 해변을 걷고 하룻밤 도장을 받아요.', '/images/character/galmae-v4.png']
]

export function km([a, b], [c, d]) {
  const R = 6371, r = Math.PI / 180
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}
export const walk = (k) => `걸어서 약 ${Math.max(1, Math.round((k * 1.3) / 4.2 * 60))}분`
export function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { got: {}, answers: {}, sent: false } } catch { return { got: {}, answers: {}, sent: false } } }
export const hhmm = (t) => new Date(t).toTimeString().slice(0, 5)

// 묵호갈매에게 묻기: 번호 버튼으로 고르고, 답은 말풍선 한 줄과 장소 카드. 미리 정리한 안내라 인터넷 없이도 바로 뜸
export const PICKS = [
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
export function route(text) {
  const t = text.replace(/\s/g, '')
  if (/밥|저녁|식당|회|먹/.test(t)) return 'dinner'
  if (/야경|밤|해랑/.test(t)) return 'night'
  if (/아이|애|유모차/.test(t)) return 'kid'
  if (/계단|오르막|힘들|다리/.test(t)) return 'easy'
  if (/숙소|잠|하룻밤|묵을/.test(t)) return 'stay'
  return 'near'
}
export function reply(id, places, got) {
  const next = places.find((p) => !got[p.id]) || places[0]
  if (id === 'near') return { p: next, why: next.say }
  const [pid, why] = WHY[id]
  const p = places.find((x) => x.id === pid)
  if (got[p.id] && id !== 'night' && id !== 'dinner') return { p: next, why: `${short(p.name)} 도장은 이미 받았어요. 다음은 ${short(next.name)}예요.` }
  return { p, why }
}

export const short = (n) => n.replace('도째비골 ', '')
export const ART = '/images/character/galmae-main.png'
// 오늘 묵호: 공식 운영 시간만 (출처 동해시 관광 누리집, 2026. 12. 17. 확인)
export function today() {
  const d = new Date(), mon = d.getDay() === 1, h = d.getHours() + d.getMinutes() / 60
  const f = []
  if (mon) f.push(['스카이밸리 오늘 휴장', '월요일은 쉬어요. 등대와 논골담길부터 걸어요.', true])
  else f.push(['스카이밸리 표 16:30까지', h < 16.5 ? '겨울 운영 10:00~17:00. 해 지기 전에 먼저 다녀와요.' : '오늘 표 판매는 끝났어요. 내일 오전에 들러요.', h >= 15.5])
  f.push(['등대 전망대 17:00까지', '09:00~17:00, 연중무휴.', false])
  f.push(['해랑전망대 21:00까지', '묵호항에서 저녁을 먹고 밤바다를 봐요.', false])
  return f
}

export const kakao = (p) => `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.pos[0]},${p.pos[1]}`
