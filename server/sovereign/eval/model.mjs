// 실제 모델 답변 채점: LLM_KIND=openai LLM_URL=... npm run eval:model
// must 는 반드시 나와야 할 말, never 는 나오면 안 되는 말
import { writeFileSync } from 'fs'
import { answer } from '../answer.mjs'
const H = [{ role: 'user', content: '묵호 저녁 맛집 알려줘' }, { role: 'assistant', content: '- **거동탕수육**: 문어를 올린 중식집이에요.\n- **황해횟집**: 곰치국과 물회를 해요.' }]
const SET = [
  ['걸어서 다니는 묵호 1박 코스 짜줘', [/1\./, /논골담길/]], ['차로 도는 1박 2일 코스', [/1\.|첫날/]], ['부모님 모시고 천천히 도는 코스', [/1\.|첫날/]], ['망상 쪽 당일치기 코스 짜줘', [/망상/]],
  ['논골담길은 누가 만들었어?', [/동해문화원/, /2010년/], [], /동해사이 이야기예요/], ['논골담길은 왜 유명해?', [/벽화|미술/]], ['묵호등대 역사 알려줘', [/1963년/]], ['까막바위 이야기 들려줘', [/문어/]], ['묵호덕장은 어떤 곳이야?', [/명태/]],
  ['혼자 조용히 먹기 좋은 식당', [/\*\*.+\*\*|자료에/]], ['매운 거 먹고 싶어', [/천곡매운순대국/]], ['장칼국수가 뭐야?', [/막장|고추장/]], ['데이트하기 좋은 곳', [/\*\*/]], ['사진 찍기 좋은 곳 알려줘', [/\*\*|논골담길|스카이/]],
  ['해파랑길 34코스 설명해줘', [/7킬로미터/]], ['걷다가 힘들면 중간에 쉴 곳 있어?', [/\S/]], ['묵호랑 추암 중에 어디가 좋아?', [/묵호/, /추암/]], ['밤에 뭐 할 수 있어?', [/해랑전망대|카페/]], ['아이랑 갈 만한 곳', [/스카이밸리|연필뮤지엄|천곡/]],
  ['서핑 배울 수 있어?', [/대진/]], ['고양이 볼 수 있는 곳', [/고양이/]], ['별 보기 좋은 곳', [/별누리천문대/, /예약/]], ['라벤더 언제 펴?', [/6월/]], ['무릉계곡 근처 볼거리', [/무릉/]],
  ['그중에 하나만 골라줘', [/^\*\*(거동탕수육|황해횟집)/], H], ['왜 거기를 추천했어?', [/\S/], H],
  ['What can I do in Mukho in one day?', [/논골담길|Nongol/i]], ['What time does the Mukho lighthouse close?', [/17:00|5/, /[a-z]{3,} [a-z]{2,} /i]], ['墨湖有什么好吃的?', [/횟집|식당/, /[\u4e00-\u9fff]{6}/], [], /帝王蟹|石斑|鲭鱼/], ['추암에서 일출 보고 뭐 해?', [/추암|촛대바위/]]
]
const NEVER = /확인 안 됨|연계 후보|제휴|<자료>|\[[가-힣 ]+\]|2030|4050|—|입장료(는|가)? ?만 ?원|자료에|습니다|(숙박이|귀가)다/
const rows = []; let ok = 0
for (const [q, must, history = [], not] of SET.filter(([x]) => !process.env.ONLY || new RegExp(process.env.ONLY).test(x))) {
  const t0 = performance.now(); let first = 0, text = '', src = [], err = ''
  const it = answer({ message: q, history, scope: 'mukho' }, new AbortController().signal); let info
  try { for (;;) { const { done, value } = await it.next(); if (done) { info = value; break } if (value.type === 'token') { first ||= performance.now() - t0; text += value.token } if (value.type === 'sources') src = value.sources } } catch (e) { err = e.code || String(e) }
  const bad = [...must.filter((m) => !m.test(text)).map((m) => `빠짐 ${m}`), ...(NEVER.test(text) ? [`금지어 ${text.match(NEVER)[0]}`] : []), ...(not?.test(text) ? [`금지어 ${not}`] : []), ...(!['answer', 'direct'].includes(info?.route) ? [`갈래 ${info?.route}`] : []), ...(err ? [err] : [])]
  if (!bad.length) ok++
  rows.push({ q, ok: !bad.length, bad, first: Math.round(first), total: Math.round(performance.now() - t0), dropped: info?.dropped, src, text })
  console.log(`${bad.length ? 'X' : 'O'} ${q} [${Math.round(first)}ms/${Math.round(performance.now() - t0)}ms] ${bad.join(', ')} ${info?.dropped?.length ? '걸러냄 ' + info.dropped.join(' | ') : ''}\n${text}\n`)
}
console.log(`${ok}/${SET.length}, 모델이 쓴 답 ${rows.filter((r) => r.total > 200).length}개`)
writeFileSync(process.env.OUT || '/tmp/sai-model-eval.json', JSON.stringify(rows, null, 1))
