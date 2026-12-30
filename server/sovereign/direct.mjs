// 정답이 자료에 있는 질문은 모델을 부르지 않는다. 시간, 요금, 주소, 조건에 맞는 가게 목록은 자료 값으로 문장을 만든다.
// 빠르고(0.01초), 틀린 값이 나올 수 없고, 모델 서버가 꺼져도 답한다. 모델은 코스와 이야기처럼 글로 엮는 질문만 맡는다
import { cards, renderCard, josa } from './knowledge.mjs'
import { koreaNow, openState } from './clock.mjs'
import { nameHits, AREAS, isFood, isCafe, isShop } from './rag.mjs'

const b = (c) => `**${c.name}**`
const eul = (w) => josa(w, '을', '를'), eun = (w) => josa(w, '은', '는')
const ida = (w) => w + (/\d$/.test(w) ? (/[013678]$/.test(w) ? '이에요' : '예요') : josa(w, '이', '') === w ? '예요' : '이에요')
const inSeason = (s, m) => { const x = s.match(/(\d{1,2})월(?:에서|부터) (\d{1,2})월/); if (!x) return true; const [a, z] = [+x[1], +x[2]]; return a <= z ? m >= a && m <= z : m >= a || m <= z }

// 영업시간 글을 여는 시간, 쉬는 날, 덧붙는 말로 나눈다
export function readHours(hours, now) {
  const r = { open: [], off: [], etc: [], always: false }
  for (const raw of hours.replace(/\s*\((.*?)\)/g, '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const s = raw.replace(/(\d{1,2}:\d{2})\s*(?:에서|부터|~)\s*(새벽 )?(\d{1,2}:\d{2})/g, (_, a, d, z) => `${a}~${d || ''}${z}`)
    if (/미운영/.test(s)) { if (inSeason(s, now.month)) r.closedSeason = s.replace(/에서/, '부터').replace(' 미운영', '까지는 운영하지 않아요'); else r.etc.push(`${s.replace(/에서/, '부터').replace(' 미운영', '까지는 운영하지 않아요')}.`) } else if (!inSeason(s, now.month)) continue
    else if (/ 또는 /.test(s) && /휴무/.test(s)) { r.off.push(s.split(' 또는 ')[0]); r.etc.push('다른 요일에 더 쉴 때도 있어요.') }
    else if (/휴무|휴관/.test(s)) r.off.push(s.replace(/\s*(휴무|휴관)/, ''))
    else if (/연중무휴|연중개방/.test(s)) r.noOff = true
    else if (/상시|24시간/.test(s) && !/미개방/.test(s)) r.always = true
    else if (/브레이크/.test(s)) r.etc.push(`${s.replace(/브레이크\s*/, '')}에는 잠시 쉬어요.`)
    else if (/마감/.test(s)) r.etc.push(`입장은 ${s.match(/\d{1,2}:\d{2}/)?.[0]}에 마감해요.`)
    else if (/매표/.test(s)) r.etc.push(`표는 ${s.replace(/매표\s*/, '')}에 살 수 있어요.`)
    else if (/통제/.test(s)) r.etc.push('날씨가 나쁘면 들어가지 못할 수 있어요.')
    else if (/문의 0/.test(s)) r.tel = s.match(/0[\d-]+/)[0]
    else if (/야간개장/.test(s)) r.etc.push('계절에 따라 밤에도 여는 날이 있어요.')
    else if (/\d:\d\d/.test(s)) r.open.push(s.replace(/^매일 /, '').replace(/^(하|동)절기 \d+월에서 \d+월 /, (m) => (m[0] === '동' ? '겨울에는 ' : '여름에는 ')))
  }
  return r
}
function sayHours(c, now, { state = true } = {}) {
  if (!c.hours) return `${b(c)}의 여는 시간은 자료에 없어요. 가기 전에 확인해 주세요.`
  const h = readHours(c.hours, now), st = openState(c.hours, now), out = []
  if (h.closedSeason) return `${b(c)}${eun(c.name).slice(c.name.length)} 지금 쉬는 기간이에요. ${h.closedSeason}.${h.open.length ? ` 문을 여는 달에는 ${h.open.join(', ')}에 열어요.` : ''}`
  if (h.always && !h.open.length) out.push(`${b(c)}${eun(c.name).slice(c.name.length)} 언제든 갈 수 있어요.`)
  else if (h.open.length) out.push(`${b(c)}${eun(c.name).slice(c.name.length)} ${h.open.join(', ')}에 열어요.`)
  else return `${b(c)}의 여는 시간은 정확한 값이 없어요. 가기 전에 확인해 주세요.`
  if (h.off.length) out.push(`${eun(h.off.join(', '))} 쉬어요.`)
  else if (h.noOff && !h.closedSeason) out.push('쉬는 날은 없어요.')
  out.push(...h.etc)
  if (state && !h.closedSeason) {
    if (st === '오늘 쉬는 날') out.push('오늘은 쉬는 날이에요.')
    if (st === '오늘 쉴 수도 있음') out.push('오늘 쉴 수도 있으니 전화로 확인하고 가세요.')
    if (st === '오늘 영업 끝남') out.push('지금은 문을 닫았어요.')
    if (st === '아직 열기 전') out.push('지금은 아직 열기 전이에요.')
    if (st === '곧 닫음') out.push('닫는 시간까지 1시간이 안 남았어요.')
    if (st === '지금 영업 중') out.push('지금 열려 있어요.')
  }
  return out.join(' ')
}
const sayPrice = (c) => (c.price ? (c.price === '무료' ? `${b(c)}${eun(c.name).slice(c.name.length)} 무료예요.` : `${b(c)} 요금은 ${ida(c.price)}.`) : `${b(c)}의 요금은 자료에 없어요. 가기 전에 확인해 주세요.`)
const sayWhere = (c) => (c.address ? `${b(c)}${eun(c.name).slice(c.name.length)} **${c.address}**에 있어요.` : `${b(c)}의 자세한 주소는 자료에 없어요. ${c.area ? `${c.area} 쪽에 있어요.` : ''}`.trim())

// 물어본 시설 정보가 자료에 있는지
const ATTR = [[/전화|연락처/, '전화번호', /0\d{1,2}-\d{3,4}-\d{4}/], [/주차/, '주차', /주차/], [/엘리베이터|승강기/, '엘리베이터', /엘리베이터|승강기/], [/화장실/, '화장실', /화장실/], [/와이파이|wifi/i, '와이파이', /와이파이/], [/휠체어/, '휠체어 이용', /휠체어/], [/유모차/, '유모차 이용', /유모차/], [/반려|애견|강아지/, '반려동물 동반', /반려/], [/콘센트/, '콘센트', /콘센트/], [/예약/, '예약', /예약/]]

// 목록 질문의 세부 조건
const DISH = [[/횟집|(^|\s)회(\s|를|가|$)|해산물/, /횟집|회(?!사)|대게|해물|물회/, '회'], [/물회/, /물회/, '물회'], [/곰치/, /곰치/, '곰치국'], [/막국수/, /막국수/, '막국수'], [/칼국수/, /칼국수/, '칼국수'], [/대게/, /대게/, '대게'], [/중식|짬뽕|짜장|탕수육/, /중식|짬뽕|탕수육/, '중식'], [/국밥|해장/, /국밥|해장|순대국|순댓국/, '국밥'], [/순두부/, /순두부/, '순두부'], [/고기|갈비/, /갈비|돼지고기|보쌈|시오야끼/, '고기'], [/조개/, /조개/, '조개구이'], [/분식|김밥/, /분식|김밥/, '분식'], [/양식|파스타|버거/, /양식|이탈리안|버거/, '양식'], [/냉면/, /냉면/, '냉면']]
const VIEW = [/바다|오션뷰|전망|뷰/, /오션뷰|조망|바다를 보|바닷가|내려다보/, '바다가 보이는 곳']
const STAY = [[/캠핑|카라반|야영/, /캠핑|카라반|야영/, '캠핑'], [/한옥/, /한옥/, '한옥'], [/게스트/, /게스트하우스/, '게스트하우스'], [/펜션/, /펜션/, '펜션'], VIEW]
const KNOWN = /묵호|무릉|추암|망상|천곡|한섬|대진|어달|북평|동해시?|여행|저녁|점심|아침|오늘|지금|내일|주말|늦게까지|늦게|심야|여는|열려|있는|문|연|하는|한|파는|먹을|먹기|좋은|갈만한|갈|만한|갈만|곳|데|집|가게|식당|맛집|먹거리|밥집|밥|추천|해줘|해주세요|알려줘|알려|줘|주세요|있어요?|있나요?|있을까요?|어디|뭐|뭘|근처|주변|쪽|에서|으로|에|을|를|은|는|이|가|도|좀|요|카페|커피|디저트|빵집?|숙소|숙박|호텔|펜션|게스트하우스|묵을|잘|캠핑장?|카라반|한옥|소품샵|소품|기념품|선물|굿즈|살|만|보이는|바다|오션뷰|전망|뷰|횟집|회|해산물|물회|곰치국?|막국수|칼국수|대게|중식|짬뽕|짜장|탕수육|국밥|해장|순두부|고기|갈비|조개|구이|분식|김밥|양식|파스타|버거|냉면|비|오는|날|올|때|실내|비오는|아이랑|아이와|아이|애들이랑|애들|애기랑|함께|같이|가족|밤|야간|야경|밤에|제일|가장|인기|유명한|하나|몇|군데|[0-9]+(곳|개|군데)?|만|볼거리|놀거리|추운|추울/g
const KNOWN_ = new RegExp(KNOWN.source.split('|').sort((x, y) => y.length - x.length).join('|'), 'g')
const plain = (q) => q.replace(/[^가-힣0-9a-z ]/gi, ' ').replace(KNOWN_, '').replace(/\s/g, '').length <= 1

const INDOOR = ['sai-009', 'sai-010', 'sai-014']
// 자료의 짧은 메모를 읽기 쉬운 문장으로 옮긴 글. 메모에 없는 내용은 더하지 않는다
const SAY = {
  'sai-001': '59미터 높이 스카이워크와 스카이사이클, 자이언트슬라이드가 있어요.', 'sai-003': '1963년에 세운 등대예요. 해발 67미터에서 바다를 볼 수 있어요.',
  'sai-004': '묵호 사람들의 생활을 그린 벽화 골목이에요. 등대오름길과 논골 1길, 2길, 3길로 이어져요.', 'sai-005': '활어판매센터와 지역 먹거리가 모인 항구예요.',
  'sai-006': '수산물과 감자전, 메밀전병, 장칼국수를 파는 시장이에요.', 'sai-007': '물이 얕고 파도가 적당해서 서핑을 많이 해요.', 'sai-008': '출판사와 인쇄소가 많던 동호동을 책방 마을로 꾸민 곳이에요.',
  'sai-009': '세계 여러 나라의 연필을 모은 국내 첫 연필 박물관이에요.', 'sai-010': '1991년 도심을 만들다가 발견한 동굴이에요.', 'sai-011': '잔디광장과 산책로, 돌리네 탐방로가 있어요.',
  'sai-012': '다른 큰 해변보다 작고 한적해요.', 'sai-014': '바닷가 모래언덕에 사는 동식물을 볼 수 있어요.', 'sai-015': '길이 150미터쯤 되는 백사장이에요.', 'sai-016': '2019년 6월에 놓은 72미터 다리예요.',
  'sai-018': '추암해변과 이어지는 조각공원이에요.', 'sai-019': '호수 2곳과 라벤더 정원이 있고 스카이글라이더와 루지를 탈 수 있어요.', 'sai-129': '문어 전설이 내려오는 검은 바위예요.', 'sai-013': '동해시 북쪽 망상에 있는 해변이에요.', 'sai-134': '망상 쪽에 있는 해수욕장이에요.'
}
const about = (c) => {
  if (SAY[c.id]) return SAY[c.id]
  const a = c.about.replace(/(\d), (\d{3})/g, '$1,$2').replace(/ 조망$/, '').replace('논골 1 2 3길', '논골 1길, 2길, 3길')
  if (!a || /가족$/.test(a)) return `${c.area || '동해'} 쪽에 있어요.`
  if (/^\d+미터, .+ 설치$/.test(a)) return `길이 ${a.replace(/미터, /, '미터이고 ').replace(/ 설치$/, '에 놓았어요')}.`
  if (/ 조망$/.test(c.about)) return `${a}이 내려다보여요.`
  if (/오션뷰와 루프탑$|오션뷰$/.test(a)) return `${josa(a, '이', '가')} 있어요.`
  if (isShop(c)) return c.menu ? `${eul(c.menu)} 팔아요.` : `${ida(a)}.`
  if (/음료$/.test(a)) return `${eul(a)} 팔아요.`
  if (/전시$/.test(a) || /,/.test(a)) return `${/전시$/.test(a) ? `${a}를 볼 수 있어요.` : `${josa(a, '이', '가')} 있어요.`}`
  if (!isFood(c) || /(집|노포|포차|식당|영업|메뉴|웨이팅|전문|카페|양조장|건축|상점)$/.test(a)) return `${ida(a)}.`
  return `${eul(a)} 내는 집이에요.`
}
function line(c, now, word) {
  const out = [about(c)]
  if (c.kind === '숙소') { if (c.address) out.push(`주소는 ${ida(c.address)}.`); return `- ${b(c)}: ${out.join(' ')}` }
  if (c.hours) {
    const h = readHours(c.hours, now)
    if (h.open.length) out.push(`${h.open.join(', ')}에 열${h.off.length ? `고 ${eun(h.off.join(', '))} 쉬어요` : '어요'}.`)
    const st = openState(c.hours, now)
    if (h.closedSeason) out.push('지금은 쉬는 기간이에요.')
    else if (st === '오늘 쉬는 날') out.push('오늘은 쉬는 날이에요.')
    else if (st === '오늘 쉴 수도 있음') out.push('오늘 쉴 수도 있어요.')
    else if (word === 'now' && st === '곧 닫음') out.push('곧 닫아요.')
  }
  else if (c.address) out.push(`주소는 ${ida(c.address.replace(/^강원(특별자치도)? /, ''))}.`)
  if (c.price && c.price !== '요금 미정') out.push(c.price === '무료' ? '무료예요.' : `요금은 ${ida(c.price)}.`)
  return `- ${b(c)}: ${out.join(' ')}`
}
export const lineOf = (c) => line(c, koreaNow())
const closes = (c) => { const m = c.hours.match(/(\d{1,2}):\d{2}\D{1,9}(\d{1,2}):(\d{2})/); if (!m) return null; const z = +m[2] + m[3] / 60; return { from: +m[1], to: z <= +m[1] ? z + 24 : z } }

function list(kind, q, scope, now) {
  const area = AREAS.find((a) => q.includes(a)) || (scope === 'mukho' ? '묵호' : '')
  const fit = { food: isFood, cafe: isCafe, stay: (c) => c.kind === '숙소', shop: isShop }[kind]
  let pool = cards.filter((c) => !c.text && fit(c) && c.about)
  const blob = (c) => `${c.name} ${c.about} ${c.menu || ''} ${c.more || ''}`
  const cond = (kind === 'food' ? DISH.filter(([re]) => re.test(q)) : kind === 'cafe' ? [VIEW].filter(([re]) => re.test(q)) : kind === 'stay' ? STAY.filter(([re]) => re.test(q)) : [])
  // 물회와 횟집이 함께 걸리면 더 좁은 쪽을 쓴다
  const use = cond.length > 1 && kind === 'food' ? cond.slice(-1) : cond
  for (const [, need] of use) pool = pool.filter((c) => need.test(blob(c)))
  const late = /늦게|심야/.test(q), nowish = /지금/.test(q), evening = /저녁/.test(q), morning = /아침/.test(q), today = nowish || /오늘/.test(q)
  const ok = (c) => {
    const s = closes(c), st = openState(c.hours, now)
    if (nowish) return st === '지금 영업 중' || st === '곧 닫음'
    if ((today || (evening && !/내일|주말|[월화수목금토일]요일/.test(q))) && st === '오늘 쉬는 날') return false
    if (late) return s && s.to >= 21
    if (morning) return s && s.from <= 9
    if (evening && s) return s.to >= 19
    return true
  }
  pool = pool.filter(ok)
  const inArea = (c) => !area || c.area === area || (c.address || '').includes(area)
  const score = (c) => (c.hours ? 2 : 0) + (c.address ? 1 : 0) + (openState(c.hours, now) === '오늘 쉬는 날' ? -1.5 : openState(c.hours, now) === '오늘 쉴 수도 있음' ? -0.8 : 0) + (c.weight || 1) * 0.1
  const sort = (l) => l.sort((x, y) => score(y) - score(x))
  let near = sort(pool.filter(inArea)), moved = false
  if (!near.length && area && pool.length) { near = sort(pool); moved = true }
  const what = [late && '늦게까지 여는', nowish && '지금 문을 연', morning && '아침에 여는'].filter(Boolean).join(' ')
  const noun = { food: use[0] ? `${use[0][2]} 식당` : '식당', cafe: use[0] ? '바다가 보이는 카페' : '카페', stay: use[0] ? (use[0] === VIEW ? '바다가 보이는 숙소' : `${use[0][2]} 숙소`) : '숙소', shop: '소품 가게' }[kind]
  const label = `${what ? `${what} ` : ''}${noun.replace('회 식당', '횟집')}`
  if (!near.length) return { text: `${area ? `${area}에서 ` : ''}${eun(label)} 자료에서 찾지 못했어요. 시간이나 메뉴를 바꿔서 말해 주시면 다시 찾아볼게요.`, ids: [] }
  const one = /하나만|한 ?곳만|1곳만/.test(q), n = one ? 1 : 3
  const top = near.slice(0, n)
  const head = moved ? `${area}에서는 ${eul(label)} 찾지 못했어요. 동해 다른 동네까지 넓히면 이런 곳이 있어요.` : `${area ? `${area} 쪽 ` : '동해에 있는 '}${label}${one ? ' 1곳을 골랐어요.' : evening ? josa(label, '이에요', '예요').slice(label.length).replace(/^/, '') + '. 저녁까지 여는 시간이 확인된 곳을 먼저 적었어요.' : `${josa(label, '이에요', '예요').slice(label.length)}.`}`
  const tail = kind === 'stay' ? '요금과 빈방은 숙소에 직접 확인해 주세요.' : /제일|가장|인기|유명/.test(q) ? '인기 순위 자료는 없어서 여는 시간과 주소가 확인된 곳을 골랐어요.' : top.some((c) => !c.hours) ? '시간을 적지 않은 곳은 가기 전에 확인해 주세요.' : ''
  return { text: `${head}\n\n${top.map((c) => line({ ...c, about: c.about + '' }, now, nowish && 'now') + (moved && c.area && !about(c).includes('쪽에 있어요') ? ` ${c.area}에 있어요.` : '')).join('\n')}${tail ? `\n\n${tail}` : ''}`, ids: top.map((c) => c.id) }
}

function walks(q) {
  const all = cards.filter((c) => c.kind === 'walk')
  const rows = all.map((c) => { const t = c.text; return { c, name: c.name, km: t.match(/거리는 약 ([\d.]+)킬로미터/)?.[1], time: t.match(/걷는 시간은 (.+?), 이용료/)?.[1], path: (t.match(/걷는 순서는 (.+?)\./)?.[1] || '').split(/, /) } }).filter((r) => r.km)
  return { text: `묵호와 어달 쪽에서 걷기 좋은 길이에요. 모두 무료예요.\n\n${rows.map((r) => `- **${r.name}**: ${r.km}킬로미터이고 ${r.time.replace('에서', '부터')}${/부터|에서/.test(r.time) ? '까지' : ''} 걸려요. ${r.path[0]}에서 ${r.path.at(-1)}까지 걸어요.`).join('\n')}\n\n처음이라면 묵호역에서 바로 시작하는 묵호 한 바퀴가 편해요.`, ids: rows.map((r) => r.c.id) }
}

const pickCards = (ids) => ids.map((i) => cards.find((c) => c.id === i)).filter(Boolean)
// 볼거리. 순위가 아니라 처음 온 사람이 걷는 순서로 둔다
const SIGHTS = { 묵호: ['sai-004', 'sai-001', 'sai-002', 'sai-003', 'sai-129'], 추암: ['sai-015', 'sai-016', 'sai-018', 'sai-017'], 천곡: ['sai-010', 'sai-012', 'sai-011'], 한섬: ['sai-012', 'sai-010'], 망상: ['sai-013', 'sai-014', 'sai-134'], 무릉: ['sai-019'], 어달: ['sai-130', 'sai-129', 'sai-131'], 대진: ['sai-007', 'sai-132'] }
const TRAIT = { 묵호: '논골담길과 묵호등대, 스카이밸리, 해랑전망대가 가까이 모여 있어서 걸어서 여러 곳을 이을 수 있어요.', 추암: '촛대바위에서 일출을 보는 바닷가예요. 해변과 출렁다리, 조각공원이 붙어 있어요.', 천곡: '도심 안에 천연 동굴이 있고 한섬해변이 가까워요.', 망상: '바닷가와 모래언덕이 있어요.', 무릉: '계곡과 호수가 있는 산 쪽이에요.', 대진: '물이 얕아서 서핑을 많이 해요.', 어달: '빨간 등대와 하얀 등대가 서 있는 조용한 항구예요.' }
const PHOTO = { 'sai-004': '골목 벽화와 바다를 함께 담을 수 있어요', 'sai-125': '나무 데크와 흔들의자에서 묵호를 내려다볼 수 있어요', 'sai-128': '영화 봄날은 간다를 찍은 곳이고 앞에 포토존이 있어요', 'sai-124': '테트라포드와 붉은 등대, 수평선을 담을 수 있어요' }
const KIDS = { 'sai-001': '스카이사이클과 자이언트슬라이드를 탈 수 있어요', 'sai-009': '세계 여러 나라의 연필을 볼 수 있어요', 'sai-010': '도심 안에 있는 천연 동굴을 걸어요', 'sai-005': '항구와 활어판매센터를 구경할 수 있어요' }
const spot = (c, now, say) => { const l = line(c, now); return say ? `- ${b(c)}: ${say}. ${l.slice(l.indexOf(': ') + 2 + about(c).length).trim()}`.trimEnd() : l }
function sights(q, scope, now) {
  const area = Object.keys(SIGHTS).find((a) => q.includes(a)) || '묵호'
  if (/사진|포토|인생샷/.test(q)) return { text: `${area === '묵호' ? '묵호에서 ' : ''}사진 찍기 좋은 곳이에요.\n\n${pickCards(Object.keys(PHOTO)).map((c) => spot(c, now, PHOTO[c.id])).join('\n')}`, ids: Object.keys(PHOTO) }
  if (/아이|애들|애기|아기|가족|어린이/.test(q)) return { text: `아이와 가기 좋은 곳이에요.\n\n${pickCards(Object.keys(KIDS)).map((c) => spot(c, now, KIDS[c.id])).join('\n')}\n\n논골담길은 경사가 있어서 유모차로 오르기 힘들 수 있어요.`, ids: Object.keys(KIDS) }
  const l = pickCards(SIGHTS[area]).filter((c) => !readHours(c.hours, now).closedSeason).slice(0, 4)
  return { text: `${area}에서 먼저 볼 만한 곳이에요.\n\n${l.map((c) => line(c, now)).join('\n')}`, ids: l.map((c) => c.id) }
}
function nights(q, scope, now) {
  const area = AREAS.find((a) => q.includes(a)) || (scope === 'mukho' ? '묵호' : '')
  const l = cards.filter((c) => !c.text && (!area || c.area === area) && c.id !== 'sai-006' && (closes(c)?.to >= 21 || c.id === 'sai-005')).sort((x, y) => (y.kind === '관광지') - (x.kind === '관광지')).slice(0, 4)
  if (!l.length) return null
  const market = now.month === 7 || now.month === 8 ? '\n\n동쪽바다중앙시장 야시장은 이번 달 금요일과 토요일 17:00~21:00에 열려요.' : ''
  return { text: `${area ? `${area}에서 ` : ''}밤에 갈 수 있는 곳이에요.\n\n${l.map((c) => line(c, now)).join('\n')}${market}`, ids: l.map((c) => c.id) }
}
// 코스는 자료의 순서를 그대로 옮긴다. 모델이 장소를 빼거나 순서를 바꾸지 못한다
function course(q, scope, now) {
  const car = /차로|자차|자동차|드라이브|렌트|운전/.test(q), slow = /부모|어르신|천천히|쉬|힐링|편하게|노약|할머니|할아버지/.test(q), active = /액티|체험|서핑|신나/.test(q)
  const area = AREAS.find((a) => q.includes(a)) || (scope === 'mukho' && !car && !slow ? '묵호' : '')
  const rows = cards.filter((c) => c.kind === 'course').map((c) => ({ c, car: c.id.includes('-car-'), one: (c.text.match(/첫날은 (.+?)(?:이다|다)\./)?.[1] || '').split(', '), two: (c.text.match(/다음 날은 (.+?)(?:이다|다)\./)?.[1] || '').split(', ') }))
  const has = (r, a) => { const i = r.one.concat(r.two).findIndex((x) => x.includes(a)); return i < 0 ? 0 : i < 2 ? 3 : 1 }
  const best = rows.map((r) => ({ ...r, v: (r.car === car ? 4 : 0) + (area ? (has(r, area) || (r.c.name.includes(area) ? 3 : 0)) * 1.5 : 0) + (slow && /천천|쉬/.test(r.c.name) ? 3 : 0) + (active && /액티비티/.test(r.c.text) ? 2 : 0) + (area === '묵호' && r.c.id === 'course-2030-walk-mukho' ? 1 : 0) })).sort((x, y) => y.v - x.v)[0]
  if (!best?.one[0]) return null
  const day = /당일|하루|반나절/.test(q) && !/1박|2일/.test(q)
  // 당일이면 물어본 동네가 나오는 날을 고르고 숙박을 뺀다
  const pickDay = area && !best.one.some((x) => x.includes(area)) && best.two.some((x) => x.includes(area)) ? best.two : best.one
  const nums = (l) => l.filter((x) => !/^(숙박|귀가)$/.test(x)).map((x, i) => { const c = cards.find((k) => !k.text && k.kind !== '숙소' && (x.includes(k.name) || k.name.includes(x) && x.length > 3)); return `${i + 1}. ${c && x.includes(c.name) ? x.replace(c.name, b(c)) : x}` }).join('\n')
  const all = (day ? pickDay : best.one.concat(best.two)).join(' ')
  const seen = cards.filter((c) => !c.text && c.hours && all.includes(c.name))
  const off = seen.map((c) => { const h = readHours(c.hours, now); return h.closedSeason ? `${eun(c.name)} 지금 쉬는 기간이에요.` : h.off.length ? `${eun(c.name)} ${h.off.join(', ').replace(/매주 /g, '')}에 쉬어요.` : '' }).filter(Boolean)
  if (/서핑/.test(all) && (now.month >= 11 || now.month <= 3)) off.push('겨울 서핑은 물이 차가우니 서핑 학교에 먼저 확인해 주세요.')
  const how = best.car ? '차로 도는' : '차 없이 걷는'
  return {
    text: `${how} ${day ? '당일' : '1박 2일'} 코스예요.\n\n${day ? nums(pickDay) : `**첫날**\n\n${nums(best.one)}\n\n**다음 날**\n\n${nums(best.two)}`}${off.length ? `\n\n${off.slice(0, 3).join(' ')}` : ''}`,
    ids: [best.c.id, ...seen.slice(0, 4).map((c) => c.id)]
  }
}

// 동해 음식이 무엇인지 묻는 말. 내용은 자료 '동해 음식 이야기' 그대로다
const FOODS = [[/장칼국수|막장/, '장칼국수', '된장과 고추장, 간장을 섞어 숙성시킨 막장에 손으로 뽑은 칼국수 면을 넣어 끓인 동해 대표 음식이에요. 동쪽바다중앙시장에 칼국수 거리가 있어요.', '칼국수'], [/곰치/, '곰치국', '곰치를 넣고 끓인 겨울 해장국이에요. 살이 부드럽고 맛이 담백해요.', '곰치국']]
// 주차와 오는 길. 출처: 동해관광 도째비골 스카이밸리와 해랑전망대 안내, 연합뉴스(2026. 9. 9.), 대한민국 구석구석
function parking(now) {
  const free = now.year <= 2026
  return { text: `묵호에서는 **묵호수변공원 주차빌딩**에 세우면 묵호항과 스카이밸리, 논골담길을 걸어서 다닐 수 있어요. ${free ? '승용차 293대가 들어가고 2026년 말까지 무료예요.' : '승용차 293대가 들어가요. 2027년에 유료로 바뀔 예정이라 요금은 현장에서 확인해 주세요.'}\n\n- **수변공원주차장**: 묵호진동 13-64\n- **일출로 노면주차장**: 묵호진동 13-2 일대\n- **묵호등대 주차장**: 묵호진동 2-244. 언덕 위라 논골담길과 등대로 바로 갈 수 있어요.\n\n주말과 성수기에는 자리가 부족할 수 있어요.`, ids: ['info-parking'] }
}
const way = (q) => ({ text: `${/서울|청량리/.test(q) ? '서울에서는 KTX가 편해요.' : '묵호역에 KTX가 서요.'}\n\n- **서울역에서 묵호역**: KTX로 2시간 30분쯤\n- **청량리역에서 묵호역**: KTX로 2시간 10분쯤\n- **서울고속버스터미널에서 동해**: 고속버스로 3시간쯤\n\n${/강릉|삼척|속초|양양/.test(q) ? '강릉처럼 가까운 도시에서 오는 시간표는 제 자료에 없어요. ' : ''}열차 시간은 코레일 **1544-7788**, 버스 시간은 동해시종합버스터미널 **033-532-3800**에서 확인해 주세요.`, ids: ['info-way'] })
const MUKHO = /묵호|논골|도째비|스카이|해랑|등대|수변|어달|중앙시장/
// 바로 답할 수 있으면 { text, ids }, 아니면 null 을 준다
export function direct({ text: q, type, hits, scope, now, lang, followUp, past = [] }) {
  if (lang !== 'ko') return null
  const weather = /날씨|기온|파도/.test(q)
  if (weather && !/(추천|갈 ?만|어디)/.test(q)) return { text: '실시간 날씨는 제가 볼 수 없어요. 떠나기 전에 기상청 날씨누리에서 동해시 예보를 확인해 주세요.\n\n비가 오면 **연필뮤지엄**이나 **천곡황금박쥐동굴**처럼 실내인 곳이 좋고, 맑으면 **논골담길**에서 **묵호등대**까지 걸어 보세요.', ids: ['sai-009', 'sai-010', 'sai-004', 'sai-003'] }
  let ids = nameHits(q)
  if (/주차|차 ?(댈|세울|대는|세우)/.test(q) && !/주차 ?(자리|공간)?.{0,4}(지금|남)|식당|맛집|카페|숙소|펜션|호텔/.test(q)) {
    const c = ids.map((i) => cards.find((k) => k.id === i)).filter((k) => k && !k.text)
    const own = c.find((k) => /주차장|무료주차/.test(`${k.address} ${k.hours}`))
    if (own) return { text: /주차장/.test(own.address) ? `${b(own)} 주차장은 **${own.address.replace(/^강원(특별자치도)? 동해시 /, '')}**에 있어요.` : `${b(own)}에는 무료로 주차할 수 있어요. 주소는 ${ida(own.address.replace(/^강원(특별자치도)? /, ''))}.`, ids: [own.id] }
    if (scope === 'mukho' ? !AREAS.some((a) => a !== '묵호' && q.includes(a)) && c.every((k) => k.area === '묵호' || MUKHO.test(k.name)) : c.length ? c.every((k) => k.area === '묵호' || MUKHO.test(k.name)) : /묵호/.test(q)) return parking(now)
  }
  if (/화장실/.test(q) && !ids.length) return { text: '화장실 위치는 제 자료에 없어요. 묵호항과 해랑전망대 쪽에서는 묵호관광안내소 **033-534-8012**에 물어보세요.', ids: ['info-way'] }
  if (/(에서|부터|출발).{0,10}(어떻게|몇 ?시간|얼마나|오|와|가|걸)|오는 ?(길|법|방법)|KTX|기차|열차|고속버스|차 ?없이 ?(오|가)/i.test(q) && /서울|청량리|강릉|삼척|속초|양양|부산|대구|원주|KTX|기차|열차|고속버스|오는 ?(길|법|방법)|묵호까지|동해까지/i.test(q) && !/코스|일정|맛집|먹/.test(q)) return way(q)
  if (/^(아 ?)?((오늘|이따|지금|내일) ?)?((아침|점심|저녁|야식) ?(은|으로|에)? ?)?(배고|출출|뭐 ?먹|먹을 ?(거|것|데|곳|만한 ?곳)|어디서 ?먹)/.test(q.trim())) return list('food', !/아침|점심|저녁|야식|내일/.test(q) && (now.minutes ?? now.min ?? 0) >= 900 ? `저녁 ${q}` : q, scope, now)
  const eat = !ids.length && !followUp && q.match(/^([가-힣]{2,6}?)(은|는|을|를|도)? ?(어디서|어디에서|어디 가서)? ?(먹|파는|맛집)/)
  if (eat && type !== 'food' && !KNOWN_.test(eat[1])) {
    KNOWN_.lastIndex = 0
    const l = cards.filter((c) => !c.text && isFood(c) && `${c.name} ${c.about} ${c.menu}`.includes(eat[1])).slice(0, 3)
    return { text: l.length ? `${eul(eat[1])} 파는 곳이에요.\n\n${l.map((c) => line(c, now)).join('\n')}` : `${eul(eat[1])} 메뉴로 적은 식당은 제 자료에 없어요. 수산물은 **묵호항** 활어판매센터에서 살 수 있어요.\n\n${list('food', '식당', scope, now).text}`, ids: l.length ? l.map((c) => c.id) : ['sai-005'] }
  }
  KNOWN_.lastIndex = 0
  // 앞에서 소개한 곳 중 1곳 고르기. 오늘 쉬는 곳은 고르지 않는다
  if (followUp && /(하나|한 ?곳|한 ?군데|1 ?곳|1 ?개)만? ?(만|골라|추천|뽑|찍)/.test(q) && !/각각|씩/.test(q)) {
    const last = past.filter((m) => m.role === 'assistant').at(-1)?.content || ''
    const l = cards.filter((c) => !c.text && last.includes(c.name)).sort((x, y) => last.indexOf(x.name) - last.indexOf(y.name))
    const st = (c) => openState(c.hours, now), ok = l.filter((c) => !/쉬는|끝남/.test(st(c)))
    const c = ok.find((k) => /영업 중|늘 열려/.test(st(k))) || ok[0]
    if (c) { const no = l.filter((k) => st(k) === '오늘 쉬는 날'); return { text: `${b(c)}${/영업 중|늘 열려/.test(st(c)) ? '을 추천해요. 지금 갈 수 있어요.'.replace(/^을/, josa(c.name, '을', '를').slice(-1)) : `${josa(c.name, '을', '를').slice(-1)} 추천해요.`} ${line(c, now).replace(/^- \*\*.*?\*\*: /, '')}${no.length ? `\n\n${eun(no.map((k) => k.name).join(', '))} 오늘 쉬는 날이라 뺐어요.` : ''}`, ids: [c.id] } }
    if (l.length) return { text: `${eun(l.map((k) => k.name).join(', '))} 오늘은 모두 문을 닫았어요. 다른 곳을 찾아 드릴까요?`, ids: l.map((k) => k.id) }
  }
  // 두 동네 비교. 어느 쪽이 낫다고 하지 않고 고르는 기준을 준다
  const two = /중에|어디가|vs|비교|차이/.test(q) && Object.keys(TRAIT).filter((a) => q.includes(a))
  if (two?.length === 2) return { text: `${two.map((a) => `- **${a}**: ${TRAIT[a]}`).join('\n')}\n\n차 없이 여러 곳을 걸어 보려면 **${two.includes('묵호') ? '묵호' : two[0]}** 쪽이 편해요.`.replace(/\n\n차 없이.*$/, two.includes('묵호') ? '$&' : ''), ids: two.flatMap((a) => SIGHTS[a].slice(0, 2)) }
  // 대신 할 수 없는 일은 첫 문장에서 알리고 이용자가 할 수 있는 길을 준다
  if (/(예약|예매|결제|주문|취소|환불)\s*(을|를)?\s*(좀\s*)?(해|부탁|잡아|진행)/.test(q) && !/해야|하나|할 ?수|되나|가능|방법|어떻게/.test(q)) {
    const c = ids.map((i) => cards.find((k) => k.id === i)).find((k) => k && !k.text), tel = c && renderCard(c).match(/0\d{1,2}-\d{3,4}-\d{4}/)?.[0]
    return { text: `예약이나 결제는 제가 대신 할 수 없어요. ${c ? `${b(c)}에 직접 연락해 주세요.${tel ? ` 문의 전화는 **${tel}**${ida(tel).slice(tel.length)}.` : ''}` : '가고 싶은 곳을 적어 주시면 주소와 여는 시간을 알려 드릴게요.'}`, ids: c ? [c.id] : [] }
  }
  if (!ids.length && followUp) { // "거기"는 앞 답변에서 맨 처음 말한 곳으로 읽는다
    const last = past.filter((m) => m.role === 'assistant').at(-1)?.content || ''
    const at = cards.filter((c) => c.id.startsWith('sai-') && last.includes(c.name)).sort((x, y) => last.indexOf(x.name) - last.indexOf(y.name))
    if (/거기|그곳|there/.test(q) || at.length === 1) ids = at.slice(0, 1).map((c) => c.id)
  }
  // 긴 이름 안에 짧은 이름이 겹치면 긴 쪽만 남긴다
  let named = ids.map((i) => cards.find((c) => c.id === i)).filter((c) => c && !c.text)
  named = named.filter((c) => !named.some((o) => o !== c && o.name.includes(c.name) && q.replace(/\s/g, '').includes(o.name.replace(/\s/g, ''))))
  const from = /어떻게 ?가|가는 ?(길|법)|까지/.test(q) && named.length === 2 && named.find((c) => new RegExp(`${c.name.replace(/[^가-힣0-9a-z ]/gi, '')}\\s*(에서|부터)`).test(q))
  if (from) named = named.filter((c) => c !== from)
  if (/볼거리|명소|가볼|구경/.test(q) && Object.keys(SIGHTS).some((a) => q.includes(a)) && plain(q.replace(/한섬|명소|가볼|구경|관광지|할|수|있어/g, ''))) return sights(q, scope, now)
  if (named.length && named.length <= 3) {
    const attr = ATTR.find(([re]) => re.test(q))
    if (attr) {
      const no = named.filter((c) => !attr[2].test(renderCard(c)))
      if (no.length === named.length) return { text: `${no.map((c) => b(c)).join(', ')}의 ${attr[1]} 정보는 아직 가지고 있지 않아요. ${no[0].address ? `주소는 ${ida(no[0].address)}. ` : ''}가기 전에 확인해 주세요.`, ids: named.map((c) => c.id) }
      if (attr[1] === '전화번호') return { text: named.filter((c) => !no.includes(c)).map((c) => `${b(c)} 문의 전화는 **${renderCard(c).match(attr[2])[0]}**${ida(renderCard(c).match(attr[2])[0]).replace(/^[\d-]+/, '')}.`).join(' '), ids: named.map((c) => c.id) }
    }
    const wants = [/몇 ?시|언제|시간|열어|열려|닫|영업|휴무|쉬|들어갈 수/.test(q) && sayHours, /얼마|요금|가격|입장료|무료/.test(q) && sayPrice, /어디|위치|주소|가는 ?(길|법)|어떻게 ?가/.test(q) && sayWhere].filter(Boolean)
    // 만든 때나 이유를 묻는 말은 이야기 질문이다
    if (wants.length && !/만들|생겼|지어|걸려|걸리|유래|코스|추천|왜/.test(q)) {
      const route = wants.includes(sayWhere) && named.length === 1 && cards.find((c) => c.kind === 'walk' && /묵호 한 바퀴/.test(c.name) && c.text.includes(named[0].name))
      const seq = route && (route.text.match(/걷는 순서는 (.+?)\./)?.[1] || '').split(', ')
      const step = (!from || from.name === '묵호역') && seq && seq.indexOf(named[0].name) > 0 ? ` 묵호역에서 걸어오면 ${seq.slice(1, seq.indexOf(named[0].name)).join(', ') || '바로 다음'}${seq.indexOf(named[0].name) > 1 ? josa(seq[seq.indexOf(named[0].name) - 1], '을', '를').slice(-1) + ' 지나서 나와요.' : '이에요.'}` : ''
      return { text: named.map((c) => wants.map((f) => f(c, now)).join(' ')).join('\n\n') + step, ids: named.map((c) => c.id) }
    }
    if (/어때|어떤 ?곳|알려|소개|뭐가 ?있|^[가-힣 ]{2,14}$/.test(q) && named.length === 1 && !/코스|추천|맛집|카페|숙소|근처|왜|유래|역사|이야기|들려/.test(q)) return { text: `${b(named[0])}: ${line(named[0], now).replace(/^- \*\*.*?\*\*: /, '')}`, ids: [named[0].id] }
    return null
  }
  const dish = /뭐야|뭐예요|뭔가요|뭐지|무엇|무슨 ?(음식|맛)|어떤 ?(음식|맛)/.test(q) && FOODS.find(([re]) => re.test(q))
  if (dish) {
    const l = cards.filter((c) => !c.text && c.kind === '맛집' && (c.name + c.about).includes(dish[3])).slice(0, 3)
    return { text: `**${dish[1]}**${eun(dish[1]).slice(-1)} ${dish[2]}\n\n${l.map((c) => line(c, now)).join('\n')}`, ids: ['story-food-donghae', ...l.map((c) => c.id)] }
  }
  if (followUp) return null
  if (type === 'pass' && /얼마|가격|요금|종류/.test(q)) return { text: '동해사이 패스는 **1일권 5,000원**, **2일권 8,000원**, **3일권 10,000원**이에요. 관광지 입장료는 들어 있지 않아서 따로 내요.', ids: ['pass-1day', 'pass-2day', 'pass-3day'] }
  if (/비 ?(오|올|가 오)|비오|우천|실내|추운|추울/.test(q) && !/카페|숙소|식당|맛집|코스/.test(q)) {
    const l = INDOOR.map((i) => cards.find((c) => c.id === i)).filter((c) => c && !readHours(c.hours, now).closedSeason)
    return { text: `비가 와도 괜찮은 실내예요.\n\n${l.map((c) => line({ ...c, about: { 'sai-009': '세계 여러 나라의 연필 전시', 'sai-010': '도심 안에 있는 천연 동굴', 'sai-014': '망상 바닷가 모래 언덕의 동식물 전시' }[c.id] }, now)).join('\n')}\n\n비바람이 센 날은 해랑전망대와 추암 출렁다리가 닫힐 수 있어요.`, ids: l.map((c) => c.id) }
  }
  if ((type === 'walk' || (type === 'course' && /산책|걷기 ?좋|둘레/.test(q))) && plain(q.replace(/산책로?|걷기|걷는|걸을|길|코스|트레킹/g, ''))) return walks(q)
  if (type === 'general' && /횟집|대게|곰치|짬뽕|막국수|국밥/.test(q)) type = 'food'
  const open = q.replace(/한섬|사진|포토존?|찍기|인생샷|데이트하기|데이트|명소|관광지|구경|가볼|들를|유모차|코스|일정|동선|짜|당일치기?|하루|반나절|박|일|차로|차|없이|자차|자동차|드라이브|걸어서|걷는|걷기|다니는|도는|돌|부모님?|어르신|모시고|모시|천천히|편하게|힐링|체험|액티비티|서핑|처음|뭐하지|하지|할|수|있어|데|혼자|둘이|친구랑|커플|연인|1박|2일/g, '')
  if (type === 'course' && !/산책|왜|각각/.test(q) && plain(open)) return course(q, scope, now)
  if (type === 'night' && plain(open)) return nights(q, scope, now)
  if (['kids', 'general'].includes(type) && /좋은|갈 ?만|가볼|볼거리|볼 ?만|명소|구경|관광지|데이트|추천|뭐 ?(하|할)/.test(q) && plain(open)) return sights(q, scope, now)
  if (['food', 'cafe', 'stay', 'shop'].includes(type) && !/코스|일정|각각/.test(q) && plain(q)) return list(type, q, scope, now)
  return null
}
