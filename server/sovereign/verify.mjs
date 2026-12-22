// 모델이 쓴 문장을 내보내기 전에 자료와 대조한다. 틀린 값이 든 문장은 화면에 나가지 않는다
import { placeNames, cards, renderCard } from './knowledge.mjs'
import { openState } from './clock.mjs'
import { hasInjection } from './policy.mjs'
import { maskPII } from './safety.mjs'
import { CORE } from './rules.mjs'

const NUM = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12 }
const clean = (s) => s.replace(/\s+/g, '')

// 글에 나온 시각, 돈, 거리, 전화번호, 도로명 번지를 비교할 수 있는 값으로 뽑는다
export function factsIn(text) {
  const out = []
  let t = text.replace(/(열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*시(?=[^가-힣]|에|부터|까지|쯤|\s|$)/g, (_, w) => `${NUM[w]}시`)
  t = t.replace(/(오전|오후|아침|저녁|밤|새벽|낮)?\s*(\d{1,2})\s*시(?!간)(?:\s*(\d{1,2})\s*분|\s*(반))?/g, (_, p, h, m, half) => { out.push(['time', (+h % 12) * 60 + (half ? 30 : +(m || 0))]); return ' ' })
  t = t.replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => { out.push(['time', (+h % 12) * 60 + +m]); return ' ' })
  t = t.replace(/([\d,]+)\s*(만|천)?\s*원/g, (_, n, u) => { out.push(['won', +n.replace(/,/g, '') * (u === '만' ? 10000 : u === '천' ? 1000 : 1)]); return ' ' })
  t = t.replace(/(\d+(?:\.\d+)?)\s*(?:km|킬로미터|킬로)/gi, (_, n) => { out.push(['km', +n]); return ' ' })
  t = t.replace(/(\d+(?:\.\d+)?)\s*(?:미터|m\b)/gi, (_, n) => { out.push(['m', +n]); return ' ' })
  t = t.replace(/0\d{1,2}[- ]\d{3,4}[- ]\d{4}/g, (x) => { out.push(['tel', x.replace(/\D/g, '')]); return ' ' })
  t = t.replace(/([가-힣]+\d*[로길])\s*(\d+(?:-\d+)?)/g, (_, r, n) => { out.push(['road', r + n]); return ' ' })
  t = t.replace(/(\d+)\s*(시간|분|년|퍼센트|%)/g, (_, n, u) => { out.push([u === '%' ? '퍼센트' : u, +n]); return ' ' })
  return out
}
const cardOf = new Map(cards.filter((c) => !c.text).map((c) => [c.name, c]))
const key = (f) => f.join(':')
const INTERNAL = /확인 안 됨|연계 후보|제휴|자료집|<\/?자료|<\/?질문|시스템 프롬프트|sai-\d|2030|4050|숙박 전환/
const LEAK = (() => {
  const c = clean(CORE)
  const lines = CORE.split(/(?<=[.다])\s+|\n/).map(clean).filter((x) => x.length >= 9)
  return (s) => { const x = clean(s); if (lines.some((l) => x.includes(l))) return true; for (let i = 0; i + 18 <= x.length; i += 4) if (c.includes(x.slice(i, i + 18))) return true; return false }
})()
// 모델이 말투를 놓친 끝말을 해요체로 맞춘다. 사실 값은 건드리지 않는다
const soft = (s) => s.replace(/자료에(는)? (나와 ?있지|있지|포함되어 있지|적혀 있지) 않아요/g, '아직 잘 몰라요').replace(/([가-힣])이다(?=[.!\s]|$)/g, '$1이에요').replace(/(귀가|코스|곳이)다(?=[.!\s]|$)/g, '$1예요').replace('곳이예요', '곳이에요').replace(/자료에(는)? (따르면,? |없(?=습|어|는))/g, (_, a, b) => (b.startsWith('없') ? '아직 없' : '')).replace(/([가-힣])입니다(?=[.!\s]|$)/g, (_, w) => w + ((w.charCodeAt(0) - 0xac00) % 28 ? '이에요' : '예요')).replace(/(있|없)습니다/g, '$1어요').replace(/합니다(?=[.!\s]|$)/g, '해요').replace(/됩니다(?=[.!\s]|$)/g, '돼요')
const EMOJI = /[\p{Extended_Pictographic}\u200d\ufe0f]/gu

export function createVerifier({ context, question, now, lang = 'ko' }) {
  // 질문에서 온 값은 시각과 기간만 믿는다. 돈과 전화와 주소는 자료에 있어야 한다
  const asked = factsIn(question).filter(([k]) => ['time', '시간', '분'].includes(k))
  const allowed = new Set([...factsIn(context), ...asked, ...factsIn(now?.label || '')].map(key))
  const ctx = clean(context)
  const dropped = []
  // 값은 그 문장이 말하는 장소의 것이어야 한다. 옆 가게의 시간이 섞이면 버린다
  const here = placeNames.map((n) => cardOf.get(n)).filter((c) => c && ctx.includes(`[${clean(c.name)}]`))
  const factsOf = new Map(here.map((c) => [c.id, new Set(factsIn(renderCard(c, now?.month ? now : undefined)).map(key))]))
  const shared = new Set([...factsIn(context.split('\n\n').filter((x) => !here.some((c) => x.startsWith(`[${c.name}]`))).join('\n')), ...asked, ...factsIn(now?.label || '')].map(key))
  let about = []
  // 외국어 질문에 한국어 문장이 나오면 버린다. 굵게 쓴 장소 이름은 빼고 센다
  const korean = (s) => { const t = s.replace(/\*\*.*?\*\*/g, '').replace(/\(.*?\)/g, ''); for (const n of placeNames) if (n.length > 1 && t.includes(n)) return (t.split(n).join('').match(/[가-힣]/g) || []).length > 6; return (t.match(/[가-힣]/g) || []).length > 6 }
  function check(s) {
    const said = here.filter((c) => s.includes(c.name))
    if (said.length) about = said
    else if (/^\s*(-|\d+\.)\s/.test(s)) about = []
    if (INTERNAL.test(s)) return `internal ${s.match(INTERNAL)[0]}`
    if (lang !== 'ko' && korean(s)) return 'language'
    if (LEAK(s)) return 'leak'
    if (hasInjection(s)) return 'injection'
    if (/https?:\/\/|www\.|\]\(|\b[\w-]+\.(com|net|org|kr|io|me|app|example)\b/i.test(s)) return 'url'
    if (lang === 'ko' && /[\u3040-\u30ff\u4e00-\u9fff\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f]/.test(s)) return 'script'
    const bad = factsIn(s).find((f) => !allowed.has(key(f)))
    if (bad) return `fact ${key(bad)}`
    if (about.length) {
      const mixed = factsIn(s).find((f) => !shared.has(key(f)) && !about.some((c) => factsOf.get(c.id).has(key(f))))
      if (mixed) return `mixed ${key(mixed)}`
      if (about.length === 1 && lang === 'ko' && now?.month && /오늘|지금/.test(s)) {
        const st = openState(about[0].hours, now)
        const shut = /쉬는 ?날|쉬어요|끝났|닫았|이용할 수 없|갈 수 없/.test(s), open = /영업 중|열려 있|이용할 수 있|갈 수 있/.test(s)
        if (st && ((shut && /영업 중|늘 열려|곧 닫음/.test(st)) || (open && /쉬는|끝남|열기 전/.test(st)))) return `state ${st}`
      }
    }
    // 목록에서 굵게 쓴 이름은 이번 자료에 있어야 한다
    const m = s.match(/^\s*(?:-|\d+\.)\s*\*\*(.+?)\*\*/)
    if (m && lang === 'ko' && !/\d/.test(m[1])) {
      const n = clean(m[1].replace(/\(.*?\)/g, ''))
      if (!ctx.includes(n)) return `name ${m[1]}`
    }
    // 자료집에 있는 장소라도 이번 자료에 없으면 근거가 없는 말이다
    const stray = placeNames.find((p) => p.length >= 4 && s.includes(p) && !ctx.includes(clean(p)))
    return stray ? `stray ${stray}` : ''
  }
  let buf = ''
  let line = '' // 지금 줄에서 이미 내보낸 글
  let skipLine = false
  const emit = (piece) => {
    const nl = /\n$/.test(piece)
    const s = piece.replace(EMOJI, '').replace(/\s*[—–]\s*/g, ', ').replace(/^#{1,6}\s*/, '')
    let out = ''
    if (!s.trim()) out = nl ? '\n' : s
    else if (!skipLine) {
      const why = check(s)
      if (!why) { out = maskPII(lang === 'ko' ? soft(s) : s, { answer: true }).text; line += out } else {
        dropped.push(why)
        // 목록 항목의 이름이나 첫 문장이 틀리면 그 줄 전체를 버린다
        if (!line && /^\s*(-|\d+\.)\s/.test(s)) skipLine = true
        else if (nl) out = '\n'
      }
    }
    if (nl) { line = ''; skipLine = false }
    return out
  }
  return {
    dropped,
    push(t) {
      buf += t
      let out = ''
      for (;;) {
        // 문장 끝과 줄 끝에서 자른다. "1." 같은 번호와 "4.5" 같은 소수는 문장 끝이 아니다
        const m = buf.match(/^[\s\S]*?(?:\n|(?<=[^\d\s][.?!]["')*]*)[ ]+)/)
        if (!m) break
        buf = buf.slice(m[0].length)
        out += emit(m[0])
      }
      return out
    },
    finish() { const out = buf ? emit(buf) : ''; buf = ''; return out }
  }
}
