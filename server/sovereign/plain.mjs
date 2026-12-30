import { byId } from './knowledge.mjs'
import { lineOf } from './direct.mjs'

// 모델이 답하지 못했거나 답이 모두 걸러졌을 때 쓰는 답. 자료의 값을 그대로 옮긴다
export function plainAnswer(ids) {
  const rows = ids.map((i) => byId.get(i)).filter((c) => c && !c.text).slice(0, 3)
  return rows.length ? `질문에 딱 맞는 답은 자료에 없어요. 가까운 곳은 여기예요.\n\n${rows.map((c) => lineOf(c)).join('\n')}` : ''
}
