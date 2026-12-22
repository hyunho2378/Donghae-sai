// 검색 채점. 예전 방식과 지금 방식을 같은 질문으로 비교한다: npm run eval
import { readFileSync, existsSync } from 'fs'
import { searchKnowledge } from '../rag.mjs'
const set = JSON.parse(readFileSync(new URL('./search.json', import.meta.url)))
const score = (find) => { let one = 0, five = 0, rr = 0; const miss = []; for (const { q, want } of set) { const ids = find(q).map((h) => h.id); const r = ids.findIndex((i) => want.includes(i)); if (r === 0) one++; if (r >= 0) { five++; rr += 1 / (r + 1) } else miss.push(`${q} -> ${ids.join(' ') || '없음'}`) } return { 질문: set.length, 첫째로_맞춤: one, 다섯_안에_맞춤: five, MRR: +(rr / set.length).toFixed(3), miss } }
const before = new URL('./rag-before.mjs', import.meta.url)
if (existsSync(before)) { const b = score((q) => []); const m = await import(before); const r = score((q) => m.searchKnowledge(q, 5)); console.log('예전', { ...r, miss: r.miss.length }) }
const now = score((q) => searchKnowledge(q, 5))
console.log('지금', now)
