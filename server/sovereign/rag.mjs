// 검색. MiniSearch(BM25)에 한국어 조사 제거와 2글자 조각을 더했다
import MiniSearch from 'minisearch'
import { cards, byId, renderCard } from './knowledge.mjs'
import { LIMITS } from './safety.mjs'
import { typeOf } from './types.mjs'

const JOSA = /(으로는|에서는|에서도|이랑은|까지는|으로|에서|에게|까지|부터|이랑|하고|처럼|보다|이나|은|는|이|가|을|를|의|에|도|만|로|와|과|랑|나)$/
const STOP = new Set(['알려줘', '알려', '추천해줘', '추천', '추천해', '있어', '있나', '어때', '좋은', '좋아', '어디', '뭐', '근처', '주변', '가는', '갈', '곳', '만한', '해줘', '설명해줘', '설명', '짜줘', '좀', '거', '수', '제일', '가장', '동해', '동해시', '여행', '주소는', '영업시간은', '권역의', 'the', 'is', 'in', 'to', 'at', 'of', 'me', 'for'])
function tokenize(text) {
  const out = []
  for (const w of String(text).toLowerCase().split(/[^0-9a-z가-힣]+/)) {
    if (!w || STOP.has(w)) continue
    const s = w.length > 2 ? w.replace(JOSA, '') || w : w
    if (STOP.has(s)) continue
    out.push(s)
    if (/[가-힣]/.test(s) && s.length > 1) for (let i = 0; i < s.length - 1; i++) out.push(`_${s.slice(i, i + 2)}`)
  }
  return out
}

const index = new MiniSearch({ fields: ['name', 'keywords', 'body'], storeFields: [], tokenize, processTerm: (t) => t })
index.addAll(cards.map((c) => ({ id: c.id, name: c.name, keywords: c.keywords.join(' '), body: c.text || [c.about, c.more, c.menu, c.area, c.address].join(' ') })))

// 사람들이 줄여 부르는 이름과 외국어 이름
const ALIAS = [
  [/스카이 ?밸리|스카이 ?워크|스카이 ?사이클|자이언트 ?슬라이드|도째비골|도깨비골|skywalk|sky ?valley/i, 'sai-001'],
  [/해랑 ?전망대|haerang/i, 'sai-002'], [/묵호 ?등대|(^|[^빨간하얀 ])등대(?!그집)|lighthouse|灯台|灯塔/i, 'sai-003'], [/논골담|벽화 ?(마을|골목)|nongol|mural/i, 'sai-004'],
  [/묵호항(?! ?방파제)|mukho port|harbou?r/i, 'sai-005'], [/중앙 ?시장|야시장|traditional market/i, 'sai-006'], [/책방 ?마을/, 'sai-008'], [/연필 ?(뮤지엄|박물관)|pencil/i, 'sai-009'],
  [/박쥐 ?동굴|천곡 ?동굴|bat cave/i, 'sai-010'], [/촛대 ?바위|candle/i, 'sai-015'], [/출렁 ?다리/, 'sai-016'], [/별유천지/, 'sai-019'], [/한섬/, 'sai-012'], [/사구/, 'sai-014'],
  [/빨간 ?등대|방파제/, 'sai-124'], [/묵호역/, 'sai-123'], [/여행 준비|준비물|체크리스트/, 'story-travel-checklist'], [/버킷/, 'story-bucket-list'], [/(장칼국수|막장|곰치국?|물회|대게).*(뭐|무엇|무슨|유래|어떤|맛이)/, 'story-food-donghae'], [/해파랑/, 'haeparang'], [/고양이|\bcats?\b/i, 'story-theme-cat']
]
const EN = [[/restaurant|dinner|lunch|eat|food/i, ' 맛집 식당 회'], [/cafe|coffee/i, ' 카페 커피'], [/hotel|stay|hostel/i, ' 숙소 호텔'], [/kids|child|family/i, ' 아이 가족'], [/night/i, ' 밤 야간 야경'], [/walk|trail/i, ' 산책 도보'], [/beach|sea/i, ' 해변 바다'], [/course|itinerary|plan/i, ' 코스 묵호'], [/souvenir|gift/i, ' 소품샵 굿즈'], [/mukho/i, ' 묵호']]
const CJK = [[/吃|美食|餐厅|晚饭|海鲜|食べ|グルメ|ご飯|夕食|レストラン/, ' 맛집 식당 회 묵호'], [/咖啡|カフェ|コーヒー/, ' 카페 커피 묵호'], [/住|酒店|ホテル|宿/, ' 숙소 묵호'], [/玩|景点|观光|観光|見どころ|おすすめ/, ' 볼거리 묵호 논골담길 도째비골 스카이밸리 해랑전망대'], [/墨湖|ムコ|ムッコ/, ' 묵호'], [/路线|行程|コース/, ' 코스 묵호'], [/灯塔|灯台/, ' 묵호등대']]
const SYN = [[/아이|애들|애기|아기|자녀|어린이|가족/, ' 가족 아이'], [/잘 ?데|잘 ?곳|묵을|숙소|숙박|호텔|펜션|게스트/, ' 숙소 숙박'], [/먹을|맛집|밥|식당|먹거리|저녁|점심|아침 ?먹/, ' 맛집 먹거리'], [/뚜벅이|차 ?없|대중교통|걸어|도보/, ' 뚜벅이 도보'], [/밤|야간|야경/, ' 밤 야간'], [/체험|놀거리|액티비티|볼거리/, ' 체험 볼거리'], [/비 ?오|비오|우천|실내|추운|추울/, ' 실내 박물관 우천'], [/기념품|선물|소품/, ' 소품샵 굿즈'], [/카페|커피/, ' 카페 커피'], [/해돋이|일출/, ' 일출 해돋이'], [/회|해산물/, ' 횟집 물회']]
export const AREAS = ['묵호', '무릉', '추암', '망상', '천곡', '한섬', '대진', '어달', '북평']

export const isFood = (c) => c.kind === '맛집' && !/카페|커피|라떼|디저트|빵|제빵/.test(`${c.name}${c.about}${c.menu}`)
export const isCafe = (c) => c.kind === '맛집' && /카페|커피|라떼|디저트|빵|제빵/.test(`${c.name || ''}${c.about || ''}${c.menu || ''}`)
// 저녁이나 아침을 물으면 그 시간에 문을 여는 집을 먼저 둔다
const span = (h = '') => { const m = h.match(/(\d{1,2}):\d{2}\D{1,6}(\d{1,2}):(\d{2})/); return m && [+m[1], +m[2] + m[3] / 60] }
const meal = (q, c) => { const s = span(c.hours); if (!s) return /늦게|심야|late/i.test(q) ? -0.4 : 0; if (/늦게|심야|late/i.test(q)) return s[1] >= 21 || s[1] < 6 ? 0.8 : -0.8; if (/저녁|dinner/i.test(q)) return s[1] >= 19 || s[1] < 6 ? 0.3 : -0.8; if (/아침|breakfast/i.test(q)) return s[0] <= 9 ? 0.4 : -0.8; return 0 }
export const isShop = (c) => c.kind === '관광지' && /소품|굿즈|오브제|편집샵|기념품/.test(`${c.about || ''}${c.menu || ''}`)
const FIT = {
  food: (c) => isFood(c) || c.id.startsWith('food-'), cafe: isCafe, stay: (c) => c.kind === '숙소', shop: isShop,
  course: (c) => c.kind === 'course' || c.kind === 'program' || c.kind === 'walk', walk: (c) => c.kind === 'walk' || c.id === 'haeparang' || /산책|해안길|바닷길/.test(c.about || ''),
  pass: (c) => c.kind === 'pass', story: (c) => c.kind === 'story', night: (c) => c.id === 'night-guide' || /(2[0-3]|0[0-2]):\d\d/.test(c.hours || ''), kids: (c) => /어린이|아이|가족|체험/.test(`${c.price || ''}${c.about || ''}${c.kind}`) || c.id.includes('family')
}

const FOLLOWUP = /아까|방금|앞에서|위에서|위의|앞의|그중|그곳|거기|여기|각각|추천(?:한|해준)|말(?:한|해준)|첫\s*번째|두\s*번째|세\s*번째|다른\s*곳|\b(there|it)\b/i
export const isFollowUpQuery = (q = '') => FOLLOWUP.test(q)
export const nameHits = (q) => {
  const hits = new Set()
  const flat = q.replace(/\s+/g, '')
  for (const c of cards) if (c.id.startsWith('sai-') && c.name.length >= 2 && !/^(고래|피아노|담다|순두부|콩키)$/.test(c.name) && flat.includes(c.name.replace(/\s+/g, ''))) hits.add(c.id)
  for (const [re, id] of ALIAS) if (re.test(q)) hits.add(id)
  return [...hits]
}

// 이름도 주제도 없는 짧은 질문("몇 시까지야?")은 바로 앞 문답의 장소를 이어받는다
export function needsHistory(message) {
  if (isFollowUpQuery(message)) return true
  if (nameHits(message).length || AREAS.some((a) => message.includes(a))) return false
  return ['hours', 'price', 'where', 'general'].includes(typeOf(message)) && message.length <= 22
}
export function buildRetrievalQuery(message, history = []) {
  if (!Array.isArray(history) || !needsHistory(message)) return message
  const recent = history.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-2).map((m) => m.content.trim()).filter(Boolean)
  return recent.length ? `${recent.join('\n')}\n${message}` : message
}

export function searchKnowledge(query, maxHits = 5, { type = typeOf(query), scope = '', message = query } = {}) {
  let q = query
  for (const [re, add] of [...SYN, ...EN, ...CJK]) if (re.test(message)) q += add
  const areas = AREAS.filter((a) => message.includes(a))
  const area = areas[0] || (/mukho/i.test(message) || scope === 'mukho' ? '묵호' : '')
  const named = nameHits(query)
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(message)) type = typeOf(q.replace(message, '')) || type
  const fit = FIT[type]
  const seen = new Map(index.search(q, { boost: { name: 4, keywords: 2.4, body: 1 }, combineWith: 'OR' }).map((r) => [r.id, r.score]))
  for (const id of named) if (!seen.has(id)) seen.set(id, 1)
  if (fit) for (const c of cards) if (fit(c) && !seen.has(c.id)) seen.set(c.id, 0.5)
  const best = Math.max(1, ...seen.values())
  const asksPlace = ['hours', 'price', 'where', 'story', 'general'].includes(type)
  const rank = [...seen].map(([id, s]) => {
    const c = byId.get(id)
    let v = s / best
    if (fit?.(c)) v += 1
    if (area && (c.area === area || c.keywords.includes(area) || (c.address || '').includes(area))) v += 0.45
    else if (area && c.area && c.area !== area) v -= 0.45
    const n = named.indexOf(id)
    if (n >= 0) v += asksPlace ? 3 : 0.8
    // 값을 묻는 질문에는 그 값이 있는 카드를 먼저 둔다
    if (type === 'price' && c.price) v += 0.3
    if (['food', 'cafe', 'shop', 'night'].includes(type) && c.hours) v += 0.25
    if (['food', 'cafe', 'shop', 'stay'].includes(type) && !c.text && !c.address) v -= 0.4
    if (type === 'food') v += meal(message, c)
    return { c, v }
  }).sort((a, b) => b.v - a.v)
  if (!rank.length) return []
  // 장소 1곳을 콕 집어 물었으면 그 장소만 준다. 다른 가게의 값이 섞이지 않게 하려는 뜻이다
  if (named.length && ['hours', 'price', 'where'].includes(type)) {
    const only = named.map((id) => byId.get(id)).filter(Boolean)
    const extra = type === 'where' ? rank.map((r) => r.c).filter((c) => c.kind === 'walk' && only.some((o) => c.text.includes(o.name))).slice(0, 1) : []
    return [...only, ...extra].slice(0, maxHits)
  }
  const top = rank[0].v
  // 말뭉치에 걸린 말이 거의 없고 종류도 모르면 자료가 없는 질문이다
  const raw = index.search(q, { combineWith: 'OR', boost: { name: 4, keywords: 2.4 } })
  // 2글자 조각만 우연히 겹친 결과는 근거로 치지 않는다
  const words = new Set(tokenize(q).filter((t) => !t.startsWith('_')))
  const solid = raw.some((r) => r.score > 4 && r.terms.some((t) => !t.startsWith('_') || words.has(t.slice(1))))
  if (!fit && !named.length && !solid) return []
  return rank.filter((r) => r.v >= top * 0.4).slice(0, maxHits).map((r) => r.c)
}

export function buildContext(hits, now, lang) {
  let out = ''
  const used = []
  for (const h of hits.slice(0, LIMITS.contextCards)) {
    const card = renderCard(h, now, lang)
    if (out.length + card.length > LIMITS.contextChars) continue
    out += (out ? '\n\n' : '') + card
    used.push(h)
  }
  return { context: out, used }
}

// 답변에 이름이 나온 자료만 출처로 돌려준다
export function findMentionedSources(answer, hits = [], maxSources = 12) {
  const flat = answer.replace(/\s+/g, '')
  const named = cards.filter((c) => c.id.startsWith('sai-') && c.link && c.name.length >= 2 && flat.includes(c.name.replace(/\s+/g, '')))
  const bold = named.filter((c) => answer.includes(`**${c.name}**`))
  const places = bold.length ? bold : named
  const guides = hits.filter((h) => h.text && !places.length)
  const list = places.length || guides.length ? [...places, ...guides] : hits.slice(0, 1)
  return [...new Map(list.map((c) => [c.id, c])).values()].slice(0, maxSources)
}
