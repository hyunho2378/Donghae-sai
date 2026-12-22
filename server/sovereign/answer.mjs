// 질문 하나를 답변으로 바꾸는 전체 순서. 거르기, 찾기, 묻기, 대조, 출처. 화면 연결과 떼어 두어 시험에서도 같은 길을 쓴다
import { say } from './safety.mjs'
import { hasInjection } from './policy.mjs'
import { gate } from './gate.mjs'
import { buildMessages } from './rules.mjs'
import { findMentionedSources } from './rag.mjs'
import { createVerifier } from './verify.mjs'
import { plainAnswer } from './plain.mjs'
import { createByteFallbackAssembler } from './byteFallback.mjs'
import { stream } from './llm.mjs'

export function prepare(input, now) {
  const p = gate(input, now, hasInjection)
  return p.route === 'answer' ? { ...p, messages: buildMessages({ ...p, history: p.past }) } : p
}

export async function* answer(input, signal, ask = stream) {
  const p = prepare(input)
  yield { type: 'meta', route: p.route, kind: p.type }
  if (p.pii?.length) yield { type: 'token', token: '개인정보로 보이는 글은 가리고 읽었어요.\n\n' }
  if (p.route !== 'answer') { yield { type: 'token', token: p.text }; const h = p.hits || []; p.answer = p.text; yield { type: 'sources', sources: h.map((c) => c.id), links: Object.fromEntries(h.filter((c) => c.link).map((c) => [c.id, c.link])) }; return p }
  const v = createVerifier(p)
  const bytes = createByteFallbackAssembler()
  let full = ''
  const out = function* (t) { if (t && (full || t.trim())) { full += t; yield { type: 'token', token: t } } }
  for await (const t of ask(p.messages, signal)) yield* out(v.push(bytes.push(t)))
  yield* out(v.push(bytes.finish())); yield* out(v.finish())
  p.dropped = v.dropped
  // 남은 글이 없거나 소개 문장만 남았으면 자료의 값을 그대로 보여 준다
  if (full.replace(/[^가-힣a-z]/gi, '').length < 12) { const plain = plainAnswer(p.hits.map((h) => h.id)) || say.empty; full += plain; yield { type: 'token', token: plain } }
  // 예약해야 들어가는 곳은 모델이 빠뜨려도 코드가 붙인다
  const book = p.hits.filter((h) => /사전 ?예약제/.test(h.text || '') && full.includes(h.name) && !/예약|reserv|book|予約|预约/i.test(full))
  if (book.length) { const n = book.map((h) => `**${h.name}**`).join(', '), t = `\n\n${{ en: `${n} requires a reservation in advance.`, ja: `${n}は事前予約が必要です。`, zh: `${n} 需要提前预约。` }[p.lang] || `${n}는 미리 예약해야 들어갈 수 있어요.`}`; full += t; yield { type: 'token', token: t } }
  p.answer = full
  const src = findMentionedSources(full, p.hits)
  yield { type: 'sources', sources: src.map((s) => s.id), links: Object.fromEntries(src.filter((s) => s.link).map((s) => [s.id, s.link])) }
  return p
}
