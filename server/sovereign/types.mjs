// 질문의 종류와 언어를 가른다. 서버와 화면이 함께 쓴다
const TYPES = [
  ['pass', /패스|1일권|2일권|3일권|이용권|스탬프/],
  ['price', /얼마|요금|가격|입장료|비용|무료|how much|price|fee/i],
  ['hours', /몇 ?시|시간|언제(?! ?(펴|피|만들))|열어|닫|영업|휴무|쉬는|오늘 ?(해|열|갈)|open|close|hours/i],
  ['where', /어디|위치|주소|가는 ?(길|법)|어떻게 ?가|찾아가|where|how (do|can) i get|address/i],
  ['course', /in (?:one|a|1) day|one[- ]day|itinerary|코스|일정|동선|당일치기|1박|2박|하루|루트|itinerary|course|plan/i],
  ['cafe', /카페|커피|디저트|빵|cafe|coffee/i],
  ['food', /맛집|먹을|먹거리|밥|식당|저녁|점심|아침|회|물회|칼국수|국밥|eat|food|restaurant|dinner|lunch/i],
  ['stay', /숙소|숙박|호텔|펜션|게스트|잘 ?(곳|데)|묵을|캠핑|hotel|stay|hostel/i],
  ['shop', /소품|기념품|굿즈|선물|souvenir|shop/i],
  ['night', /밤|야간|야경|저녁 ?이후|night/i],
  ['kids', /아이|아기|가족|어린이|유모차|kids|family|child/i],
  ['walk', /산책|걷기|걸어|트레킹|해파랑|walk|trail/i],
  ['story', /역사|유래|이야기|누가|왜|만들었|story|history/i]
]
export const typeOf = (q) => TYPES.find(([, re]) => re.test(q))?.[0] || 'general'

export function langOf(q) {
  if (/[가-힣]/.test(q)) return 'ko'
  if (/[\u3040-\u30ff]/.test(q)) return 'ja'
  if (/[\u4e00-\u9fff]/.test(q)) return 'zh'
  return /[a-z]{2}/i.test(q) ? 'en' : 'ko'
}
