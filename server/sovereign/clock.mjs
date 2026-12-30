// 한국 시각과 장소의 오늘 운영 상태. 모델에게 계산을 맡기지 않고 여기서 끝낸다
const DAYS = ['일', '월', '화', '수', '목', '금', '토']

export function koreaNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: 'numeric' }).formatToParts(date).map((x) => [x.type, x.value]))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  return { year: +p.year, month: +p.month, date: +p.day, day, minutes: +p.hour * 60 + +p.minute, label: `${p.month}월 ${p.day}일 ${DAYS[day]}요일 ${p.hour.padStart(2, '0')}:${p.minute.padStart(2, '0')}` }
}

const inSeason = (a, b, m) => (a <= b ? m >= a && m <= b : m >= a || m <= b)
const toMin = (h, m) => +h * 60 + +m

// 영업시간 글에서 오늘 적용되는 시간과 휴무를 고른다. 확실하지 않으면 null 을 준다
export function openState(hours = '', now = koreaNow()) {
  if (!hours || /확인 안 됨|미기재|확인 필요/.test(hours)) return null
  const today = DAYS[now.day]
  const shut = hours.match(/(\d{1,2})월에서 (\d{1,2})월 미운영/)
  if (shut && inSeason(+shut[1], +shut[2], now.month)) return '지금 쉬는 기간'
  if (/상시|24시간/.test(hours) && !/미개방/.test(hours)) return '늘 열려 있음'
  for (const seg of hours.split(',')) {
    if (!/휴무|휴관/.test(seg)) continue
    const days = [...seg.matchAll(/([월화수목금토일])요일/g)].map((x) => x[1])
    if (!days.includes(today)) continue
    return /마지막|또는|첫|둘째|셋째|격주/.test(seg) ? '오늘 쉴 수도 있음' : '오늘 쉬는 날'
  }
  const ranges = []
  for (const seg of hours.split(',')) {
    if (/휴무|휴관|브레이크|라스트|매표|입장/.test(seg)) continue
    const t = seg.match(/(\d{1,2}):(\d{2})\s*(?:에서|부터|~)\s*(?:새벽\s*)?(\d{1,2}):(\d{2})/)
    if (!t) continue
    const s = seg.match(/(\d{1,2})월에서 (\d{1,2})월/)
    if (s && !inSeason(+s[1], +s[2], now.month)) continue
    const weekend = now.day === 0 || now.day === 6
    if (/평일/.test(seg) && weekend) continue
    if (/주말/.test(seg) && !weekend) continue
    const only = [...seg.matchAll(/([월화수목금토일])요일/g)].map((x) => x[1])
    if (only.length && !only.includes(today)) continue
    ranges.push({ from: toMin(t[1], t[2]), to: toMin(t[3], t[4]), exact: only.length || /평일|주말/.test(seg) })
  }
  const r = ranges.find((x) => x.exact) || ranges[0]
  if (!r) return null
  const end = r.to <= r.from ? r.to + 1440 : r.to
  const at = now.minutes < r.from && end > 1440 && now.minutes + 1440 < end ? now.minutes + 1440 : now.minutes
  if (at < r.from) return '아직 열기 전'
  if (at >= end) return '오늘 영업 끝남'
  return end - at <= 60 ? '곧 닫음' : '지금 영업 중'
}
