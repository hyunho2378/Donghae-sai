// 자료집 원본을 공개해도 되는 사실 카드로 바꾼다: npm run cards
// 원본에는 내부 기획 메모와 '확인 안 됨' 표시가 섞여 있어 화면 파일에 싣지 않는다. 서버와 화면은 이 결과(cards.json)만 읽는다
import { readFileSync, writeFileSync } from 'fs'
import { hasInjection } from '../sovereign/policy.mjs'

const raw = JSON.parse(readFileSync(new URL('../data/donghae-knowledge.json', import.meta.url)))
const TITLE = { food: '식당 모음', course: '여행 코스', program: '여행 프로그램', walk: '걷는 길', story: '동해 이야기', pass: '동해사이 패스', night: '밤에 여는 곳' }
const PRIVATE_IDS = new Set(['positioning'])
const PLAN = /^program-/ // 아직 운영하지 않는 여행 프로그램 기획안
const PRIVATE = /확인 안 됨|미기재|제휴|연계 후보|후보군|추천 대상|숙박 전환|체류시간|체류를|병목|포지셔닝|본전|수요를|수요층|타깃|타겟|데이터 참여|세션 ID|\.md|비즈니스|매출|추진 중|설문 결과|거점 기능|지역성을 보여/
const sentences = (t) => t.replace(/\n+/g, ' ').split(/(?<=다\.|\D\.)\s+/).map((s) => s.trim()).filter(Boolean)
const pick = (t, re) => { const m = t.match(re); return m && !/확인 안 됨|미기재/.test(m[1]) ? m[1].trim() : '' }

function tidy(t) {
  return t
    .replace(/2030 뚜벅이 코스|4050 뚜벅이 코스|2030 자차 코스|4050 자차 코스/g, (m) => (/뚜벅이/.test(m) ? '차 없이 걷는 코스' : '차로 도는 코스'))
    .replace(/DAY 1[은는]?/g, '첫날은').replace(/DAY 2[은는]?/g, '다음 날은')
    .replace(/(\d{1,2}:\d{2})\s*(?:에서|부터)\s*(\d{1,2}:\d{2})/g, '$1~$2')
    .replace(/^\s*\d{2} (?=\S)/, '').replace(/^(.{2,30}?)[은는] 동해사이 이야기다\. /, '$1. ').replace(/한 문장 정의는 /g, '').replace(/(함|원하지 않는|선호하지 않는) 에게/g, '$1 여행자에게').replace(/골목는/g, '골목은')
    .replace(/걷는 순서는 (.+?)\./g, (m) => m.replace(/ 에서 /g, ', ')).replace(/([가-힣A-Za-z0-9])([은는이가을를])(?= )/g, (m, a, j) => m)
    .replace(/(2030|4050)\s*(대상|강추천|야간과 사진|경관|사진|해설)?\s*/g, '')
}

// 기획 메모에서 온 '후보, 선택지, 재확인' 같은 말은 특징이 아니다
const tidyAbout = (t) => (/후보|선택지|재확인|선택하기 쉬운/.test(t) ? '' : t.replace(/\.$/, '').replace(/(\d), (\d{3})/g, '$1,$2').replace(/ 22시$/, ''))

function nameOf(item, c, text) {
  const [kind] = item.id.split('-')
  if (kind === 'walk') return c.match(/^\d+ (.+?)[은는] 묵호 권역/)?.[1].replace('34번길', '34코스') || TITLE.walk
  if (kind === 'story') return text.split('. ')[0]
  if (kind === 'course') return text.split('. ')[0].replace(/^차 없이 걷는 코스 |^차로 도는 코스 /, '')
  return TITLE[kind] || item.keywords[0]
}

function build(item) {
  if (PRIVATE_IDS.has(item.id) || PLAN.test(item.id)) return null
  if (hasInjection(item.content)) { console.warn(`[knowledge] ${item.id} 항목에 지시문으로 보이는 글이 있어 뺐습니다`); return null }
  const c = item.content
  if (!item.id.startsWith('sai-')) {
    const text = tidy(sentences(c).filter((s) => !PRIVATE.test(s)).join(' ')).slice(0, 900)
    return text ? { id: item.id, name: nameOf(item, c, text), kind: item.id.split('-')[0], area: '', text, hours: '', link: item.link, keywords: item.keywords, weight: item.weight || 1 } : null
  }
  const name = item.keywords[0]
  const head = c.match(/^(.+?)[은는] (.+?) 권역의 (\S+?)다\.\s*(.*?)\s*주소는/)
  const hours = pick(c, /영업시간은 (.+?)\.(?=\s|$)/)
  const card = {
    id: item.id, name, kind: head?.[3] || '', area: /확인 안 됨/.test(head?.[2] || '') ? '' : head?.[2] || '',
    about: tidyAbout(head?.[4] || ''), address: pick(c, /주소는 (.+?)\. 영업/), hours,
    price: pick(c, /가격은 (.+?)\.(?=\s|$)/), menu: pick(c, /메뉴는 (.+?)\.(?=\s|$)/),
    link: item.link, keywords: item.keywords, weight: item.weight || 1
  }
  const tail = c.split(/추천 대상은 [^.]*\./)[1] || ''
  card.more = tidy(sentences(tail).filter((s) => !PRIVATE.test(s) && !/^메뉴는/.test(s)).join(' ')).slice(0, 260)
  return card
}

// 공식 자료에서 옮긴 안내. 출처: 동해관광(dh.go.kr/tour), 연합뉴스 2026. 9. 9., 대한민국 구석구석
const INFO = [
  { id: 'info-parking', name: '묵호 주차장', kind: 'info', area: '묵호', text: '묵호 주차장은 묵호수변공원 주차빌딩과 수변공원주차장 묵호진동 13-64, 일출로 노면주차장 묵호진동 13-2 일대, 묵호등대 주차장 묵호진동 2-244가 있다. 주차빌딩은 2026년 9월 9일 열었고 승용차 293대와 버스 12대가 들어간다. 2026년 말까지 무료이고 2027년에 유료로 바뀔 예정이다.', hours: '', link: '', keywords: ['묵호 주차장', '주차', '주차빌딩'], weight: 1 },
  { id: 'info-way', name: '동해 오는 길', kind: 'info', area: '묵호', text: '서울역에서 묵호역까지 KTX로 약 2시간 30분, 청량리역에서 묵호역까지 약 2시간 10분 걸린다. 서울고속버스터미널에서 동해까지 고속버스로 약 3시간 걸린다. 열차 문의는 코레일 1544-7788, 버스 문의는 동해시종합버스터미널 033-532-3800, 묵호관광안내소는 033-534-8012다.', hours: '', link: '', keywords: ['오는 길', 'KTX', '고속버스'], weight: 1 }
]
const cards = [...raw.map(build).filter(Boolean), ...INFO].map((c) => ({ ...c, hours: tidy(c.hours), price: c.price && tidy(c.price), keywords: c.keywords.filter((k) => !/2030|4050|제휴|후보/.test(k)) }))
const left = cards.filter((c) => PRIVATE.test(JSON.stringify({ ...c, keywords: [] })))
if (left.length) { console.error('내부 문장이 남은 카드', left.map((c) => c.id)); process.exit(1) }
writeFileSync(new URL('../sovereign/cards.json', import.meta.url), `[\n${cards.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`)
console.log(`카드 ${cards.length}장`)
