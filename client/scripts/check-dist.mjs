// 공개 전 검사. 내부 문장, 비밀값, 개발용 주소가 공개 파일에 있으면 빌드를 멈춘다
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const BAD = [[/localhost:3000|127\.0\.0\.1/, '개발용 주소'], [/재확인 필요(?![|/])|기획안_|연계 후보|제휴 (후보|맛집|숙소)|검증 완료/, '내부 문장'], [/sk-[A-Za-z0-9]{20}|postgres(ql)?:\/\/\w|AIza[\w-]{30}|ghp_\w{30}|-----BEGIN/, '비밀값'], [/hasInjection|동해시청 관광과와|공공 협력 사업/, '빼기로 한 내용'], [/sourceMappingURL/, '원본 지도']]
let bad = 0, n = 0
const walk = (d) => readdirSync(d).forEach((f) => { const q = join(d, f); if (statSync(q).isDirectory()) return walk(q); if (!/\.(js|css|html|json|xml|txt|map)$/.test(f)) return; n++; const t = readFileSync(q, 'utf8'); for (const [re, w] of BAD) { const m = t.match(re); if (m) { bad++; console.error(`${q}: ${w} [${t.slice(Math.max(0, m.index - 25), m.index + 30)}]`) } } })
walk('dist'); console.log(`공개 파일 ${n}개 검사, 문제 ${bad}건`); process.exit(bad ? 1 : 0)
