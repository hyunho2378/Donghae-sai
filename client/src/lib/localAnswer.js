// 화면 안에서 답을 만든다. 서버와 같은 엔진(server/sovereign/gate.mjs)을 쓰므로 고칠 곳은 1군데다
import { gate } from '@sai/gate.mjs'
import { plainAnswer } from '@sai/plain.mjs'
import { say } from '@sai/safety.mjs'
import { ready } from '../features/mukho/answers'

const linksOf = (hits) => Object.fromEntries(hits.filter((h) => h.link).map((h) => [h.id, h.link]))
const pack = (text, hits) => ({ text, sources: hits.map((h) => h.id), links: linksOf(hits) })

// 정답이 자료에 있거나 위급한 질문. 이때는 질문이 기기 밖으로 나가지 않는다
export function instant(message, history = [], scope = '') {
  const p = gate({ message, history, scope })
  return p.route === 'answer' || p.route === 'empty' ? null : { ...pack(p.text, p.hits || []), route: p.route }
}

// 서버가 응답하지 않을 때 쓰는 답. 미리 쓴 답이 있으면 그 답을, 없으면 찾은 자료의 값을 그대로 보여 준다
export function buildLocalAnswer(message, history = [], scope = '') {
  const now = instant(message, history, scope)
  if (now) return now
  const r = ready(message)
  if (r) return r
  const p = gate({ message, history, scope })
  const text = p.hits && plainAnswer(p.hits.map((h) => h.id))
  return text ? pack(text, p.hits.filter((h) => !h.text).slice(0, 3)) : pack(say.empty, [])
}
