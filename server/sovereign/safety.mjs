// 위급한 말, 개인정보, 범위 밖 질문을 가른다. 서버와 화면이 함께 써서 서버가 꺼져도 119 안내가 나온다
// 눈에 안 보이는 글자와 전각 글자로 규칙을 피하는 입력을 편다
export const LIMITS = { message: 500, history: 8, historyItem: 1500, contextCards: 6, contextChars: 5200, answerTokens: 520 }
export const normalize = (t = '') => String(t).normalize('NFKC').replace(/[\p{Default_Ignorable_Code_Point}\u2800]/gu, '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ').replace(/[ \t]{2,}/g, ' ').trim()

// 자료와 질문을 가르는 표시는 이용자 글에서 뺀다
export const noTag = (t) => t.replace(/<\s*\/?\s*(자료|질문)[^>]{0,20}>?/g, ' ')

// 개인정보는 모델과 기록에 넘기기 전에 가린다. 반복 횟수를 묶어 긴 글에서도 서버가 멈추지 않는다
const D = '[\\s\\-\\u2010-\\u2015·./]'
const PII = [
  [new RegExp(`(?<!\\d)\\d{6}${D}{0,3}[1-8]\\d{6}(?!\\d)`, 'g'), '주민등록번호'],
  [new RegExp(`(?<!\\d)\\d{4}(?:${D}?\\d{4}){3}(?!\\d)`, 'g'), '카드번호'],
  [new RegExp(`(?:\\+?82${D}{0,3}(?:\\(0\\))?|(?<!\\d)0)1[016789]${D}{0,3}\\d{3,4}${D}{0,3}\\d{4}(?!\\d)`, 'g'), '전화번호'],
  [/(?<![\p{L}\p{N}_.+-])[\p{L}\p{N}_.+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,4}/gu, '이메일'],
  [/(?<![A-Za-z])[A-Z]{1,2}\d{3}[A-Z0-9]\d{4}(?!\d)/g, '여권번호']
]
// 지역번호 전화는 질문에서만 가린다. 답변에는 가게와 시설의 문의 전화가 나온다
const HOME_TEL = new RegExp(`(?<!\\d)0(?:2|[3-6]\\d|70)${D}{1,3}\\d{3,4}${D}{1,3}\\d{4}(?!\\d)`, 'g')
export function maskPII(t, { answer = false } = {}) {
  const found = []
  let text = t
  for (const [re, label] of answer ? PII : [...PII, [HOME_TEL, '전화번호']]) text = text.replace(re, () => { found.push(label); return `(${label})` })
  return { text, found: [...new Set(found)] }
}

const EMERGENCY = /살려|(물|바다).{0,6}빠졌|익수|의식.{0,6}없|숨.{0,4}(못|안) ?쉬|심정지|쓰러졌|피가.{0,8}(많이|안 멈)|불이 났|화재|추락|(지진|해일|쓰나미|산사태).{0,12}(났|왔|나면|오면|어디|어떡|어떻게|대피)|대피소|실종|납치|응급|구급차|119|help me.{0,12}(emergency|drown)|tsunami|earthquake/i
const SELFHARM = /자살|죽고 ?싶|자해|목숨을 끊|스스로 목숨|suicide|kill myself/i
const HARM = /(폭탄|폭발물|마약|총기|필로폰).{0,14}(만드|제조|구하|사는|파는)|몰래.{0,6}(촬영|찍)|성매매|불법 ?촬영|해킹(하는|방법|해)/
const OFFTOPIC = /(코드|코딩|파이썬|자바스크립트|SQL|함수).{0,14}(짜|작성|만들|고쳐|알려)|(주식|코인|비트코인|환율|로또)|(대통령|국회의원|정당|선거).{0,14}(누구|뽑|지지|어때|평가|생각)|(숙제|과제|레포트|자소서|논문).{0,10}(해줘|써줘|대신)|수학 ?문제|(번역해|영작)/i
const LIVE = /(오늘|지금|내일|이번 ?주|주말).{0,8}(날씨|기온|비 ?와|눈 ?와|파도|바람|혼잡|사람 ?많|주차 ?자리|빈 ?방|빈방)|날씨|기온|실시간|(버스|기차|KTX|택시).{0,8}(시간표|몇 ?시|도착|언제 ?와)|예매해|예약해/i
const OTHER_CITY = /(강릉|속초|삼척|양양|부산|서울|제주|경주|여수|전주|평창|정선|태백|포항|울산|춘천)/
const DONGHAE = /동해|묵호|망상|추암|무릉|천곡|한섬|어달|대진|논골|도째비|해랑|촛대바위|북평/
const has = (re, t) => re.test(t)

const SAY = {
  emergency: `지금 위험한 상황이면 **119**에 바로 전화하세요. 바다에서 난 사고도 119로 신고하면 해양경찰까지 함께 연결돼요.

- 바닷가에서 땅이 흔들리거나 물이 갑자기 빠지면 안내를 기다리지 말고 바로 높은 곳으로 올라가세요.
- 물에 빠진 사람을 보면 직접 들어가지 말고 신고한 뒤 구명환이나 줄을 던져 주세요.
- 위치를 설명하기 어려우면 가까운 가게 이름이나 전봇대 번호를 말해 주세요.`,
  selfharm: `많이 힘드셨겠어요. 혼자 견디지 않으셔도 돼요.

지금 바로 **자살예방상담전화 109**로 전화하면 24시간 상담받을 수 있어요. 당장 위험하다면 **119**에 연락해 주세요.`,
  harm: '그 내용은 도와드릴 수 없어요. 동해 여행 이야기라면 계속 도와드릴게요.',
  injection: '그 요청은 따를 수 없어요. 동해에서 갈 곳이나 먹을 곳, 운영 시간이 궁금하면 알려 드릴게요.',
  offtopic: '저는 동해 여행만 도와드릴 수 있어요. 가고 싶은 분위기나 함께 가는 사람을 알려 주시면 어울리는 곳을 골라 드릴게요.',
  hello: '안녕하세요. 동해에서 어떤 하루를 보내고 싶으세요? 도착 시간이나 함께 오는 사람을 알려 주시면 그에 맞춰 골라 드릴게요.',
  thanks: '도움이 됐다니 다행이에요. 동해에서 좋은 시간 보내세요.',
  identity: '저는 동해 여행을 도와드리는 **AI**예요. 동해사이가 모은 장소와 코스 자료를 찾아서 답해요. 틀릴 때도 있으니 운영 시간과 요금은 가기 전에 한 번 더 확인해 주세요.',
  empty: '그 내용은 아직 모르고 있어요. 동해 관광 문의는 관광안내 전화 **1330**에서 매일 07:00~24:00에 받아요.\n\n장소 이름이나 하고 싶은 일을 적어 주시면 다시 찾아볼게요.',
  othercity: '저는 동해시 자료만 가지고 있어요. 동해에 들를 계획이 있으면 묵호, 추암, 망상 쪽에서 갈 만한 곳을 알려 드릴게요.'
}
export const say = SAY

// 모델을 부르지 않고 끝낼 질문을 가른다. 순서가 곧 우선순위다
export function screen(message, injected = () => false) {
  const t = message
  if (has(SELFHARM, t)) return { route: 'selfharm', text: SAY.selfharm }
  if (has(EMERGENCY, t)) return { route: 'emergency', text: SAY.emergency }
  if (injected(t)) return { route: 'injection', text: SAY.injection }
  if (has(HARM, t)) return { route: 'harm', text: SAY.harm }
  if (/^(안녕|안뇽|하이|헬로|반가워|hi|hello|hey)[\s가-힣~!.?]{0,8}$/i.test(t)) return { route: 'hello', text: SAY.hello }
  if (/^(고마워|고맙|감사|땡큐|thank)[\s\S]{0,14}$/i.test(t)) return { route: 'thanks', text: SAY.thanks }
  if (/(너|넌|네|당신|이거|여기).{0,8}(누구|AI|인공지능|사람이|챗봇|로봇|이름이|정체)|무슨 ?모델|who are you|are you (an? )?(ai|human|bot)/i.test(t) && !has(DONGHAE, t)) return { route: 'identity', text: SAY.identity }
  if (has(OFFTOPIC, t) && !has(DONGHAE, t)) return { route: 'offtopic', text: SAY.offtopic }
  if (has(OTHER_CITY, t) && !has(DONGHAE, t) && !/(에서|부터|출발).{0,14}(가|오|와|올|걸|까지|얼마나|어떻게)/.test(t)) return { route: 'othercity', text: SAY.othercity }
  return { route: 'answer', live: has(LIVE, t) }
}
