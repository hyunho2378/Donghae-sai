// 모델을 부르기 전 단계. 위급 안내, 개인정보 가리기, 바로 답할 수 있는 질문, 자료 찾기. 서버와 화면이 같은 코드를 쓴다
import { normalize, noTag, screen, maskPII, say, LIMITS } from './safety.mjs'
import { typeOf, langOf } from './types.mjs'
import { buildContext, buildRetrievalQuery, needsHistory, searchKnowledge } from './rag.mjs'
import { byId, placeNames } from './knowledge.mjs'
import { direct } from './direct.mjs'
import { koreaNow } from './clock.mjs'

export function gate({ message, history = [], scope = '' }, now = koreaNow(), injected) {
  const { text, found } = maskPII(noTag(normalize(message)))
  const gate_ = screen(text, injected)
  if (gate_.route !== 'answer') return { route: gate_.route, text: gate_.text, pii: found }
  // 이전 대화는 화면이 보내는 글이라 꾸밀 수 있다. 먼저 자르고, 답변 쪽 글은 거기 나온 장소 이름만 뽑아 쓴다
  const past = history.slice(-LIMITS.history).map((m) => {
    const cut = noTag(normalize(String(m.content).slice(0, LIMITS.historyItem + 200)))
    if (m.role === 'user') return { role: 'user', content: maskPII(cut).text.slice(0, LIMITS.message) }
    const names = placeNames.filter((n) => n.length > 1 && cut.includes(n)).sort((a, b) => cut.indexOf(a) - cut.indexOf(b)).slice(0, 8)
    return { role: 'assistant', content: names.length ? `앞에서 소개한 곳은 ${names.join(', ')}이에요.` : '' }
  }).filter((m) => m.content && !injected?.(m.content))
  const followUp = past.length > 0 && needsHistory(text)
  const eachOne = followUp && /각각|하나씩|한\s*곳씩|1\s*(개|곳)씩/.test(text)
  const query = buildRetrievalQuery(text, past)
  const type = typeOf(text)
  const lang = langOf(text)
  const now_ = direct({ text, type, scope, now, lang, followUp, past })
  if (now_) return { route: 'direct', type, lang, pii: found, text: now_.text, hits: now_.ids.map((i) => byId.get(i)).filter(Boolean) }
  const hits = searchKnowledge(query, followUp ? 6 : 5, { type, scope, message: followUp ? query : text })
  if (!hits.length) return { route: 'empty', text: say.empty, pii: found }
  const { context, used } = buildContext(hits, now, lang)
  return { route: 'answer', type, lang, pii: found, hits: used, context, now, question: text, past, live: gate_.live, followUp, eachOne }
}

