// 공개용 사실 카드와 카드를 글로 옮기는 함수. 카드는 scripts/build-cards.mjs 가 만든다
import cards from './cards.json' with { type: 'json' }
import { koreaNow, openState } from './clock.mjs'

const JONG = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 > 0 }
export { cards }
export const byId = new Map(cards.map((c) => [c.id, c]))
export const placeNames = [...new Set(cards.filter((c) => c.id.startsWith('sai-')).map((c) => c.name))]

export const josa = (w, a, b) => w + (JONG(w) ? a : b)

// 모델에게 넘기는 카드 한 장. 값이 있는 줄만 쓴다
const KO_STATE = { '지금 영업 중': '지금 열려 있다', '곧 닫음': '지금 열려 있지만 1시간 안에 닫는다', '오늘 영업 끝남': '지금은 문을 닫았다', '아직 열기 전': '지금은 열기 전이다', '오늘 쉬는 날': '오늘은 쉬는 날이다', '오늘 쉴 수도 있음': '오늘 쉴 수도 있다', '늘 열려 있음': '', '지금 쉬는 기간': '지금은 쉬는 계절이다' }
const EN_STATE = { '지금 영업 중': 'open now', '곧 닫음': 'closing within an hour', '오늘 영업 끝남': 'already closed for the day (past closing time)', '아직 열기 전': 'not open yet today', '오늘 쉬는 날': 'regular day off today', '오늘 쉴 수도 있음': 'may be closed today', '늘 열려 있음': 'always accessible', '지금 쉬는 기간': 'closed for the season' }
export function renderCard(c, now = koreaNow(), lang = 'ko') {
  if (c.text) return `[${c.name}]\n${c.text}`
  const state = openState(c.hours, now)
  return [`[${c.name}]`, c.kind && c.kind !== '관광지' && `종류 ${[c.area, c.kind].filter(Boolean).join(' ')}`, c.about && `특징 ${c.about}`, c.more && `설명 ${c.more}`,
    c.address && `주소 ${c.address}`, c.hours && `시간 ${c.hours}`, state && (lang === 'ko' ? KO_STATE[state] : `Today: ${EN_STATE[state]}`), c.price && `요금 ${c.price}`, c.menu && `메뉴 ${c.menu}`].filter(Boolean).join('\n')
}
