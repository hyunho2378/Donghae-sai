// 공개 화면에 나갈 자료만 남긴다. 원본 json 은 그대로 두고 빌드할 때 걸러 낸다
import { cards } from '../../server/sovereign/knowledge.mjs'

const DROP = new Set(['source', 'verified', 'target', 'target_audience', 'target_persona'])
const INNER = /재확인|확인 필요|자료 대기|검증 완료|기획안|우선순위|벤치마킹|KPI/
export const cleanText = (t) => t.split(/(?<=[.!?])\s+/).filter((s) => !INNER.test(s)).join(' ')
  .replace(/제휴 (맛집|숙소|카페|가게)/g, '코스 안 $1').replace(/제휴처/g, '코스 안 가게').replace(/(숙박|식사|국밥|체류|휴식|방문|코스) 후보/g, '$1').replace(/ 연계 또는 종료/, ' 사이에서 마무리').replace(/, *(점포별|공식)? *$/, '').trim()
export function clean(o) {
  if (typeof o === 'string') return cleanText(o)
  if (Array.isArray(o)) return o.map(clean)
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([k]) => !DROP.has(k)).map(([k, v]) => [k, clean(v)]))
  return o
}
// 장소 소개 한 줄은 기획 메모 대신 자료 카드의 소개를 쓴다
const about = new Map(cards.filter((c) => c.about).map((c) => [c.id, c.about.replace(/\.{2,}$/, '')]))
export const cleanAll = (d) => clean(d).map?.((o) => { const a = about.get(o?.id); return a ? { ...o, tagline: a, short_description: o.short_description && o.short_description !== o.tagline ? o.short_description : a } : o }) ?? clean(d)
export const publicData = () => ({ name: 'public-data', enforce: 'pre', transform(code, id) { return /src\/data\/[\w-]+\.json$/.test(id) ? { code: JSON.stringify(cleanAll(JSON.parse(code))), map: null } : null } })
