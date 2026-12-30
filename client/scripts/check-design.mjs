// 디자인 규칙 검사: node scripts/check-design.mjs 파일.css ... 어긋나면 실패한다
import { readFileSync } from 'fs'
let bad = 0
for (const f of process.argv.slice(2)) {
  const s = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  const say = (i, why, v) => { bad++; console.log(`${f}:${s.slice(0, i).split('\n').length} ${why}: ${v.trim().slice(0, 90)}`) }
  for (const m of s.matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;{}]+)/g)) {
    const [, p, v] = m, i = m.index
    if (/^border(-(top|right|bottom|left|width))?$/.test(p) && !/^(0|none)\b/.test(v)) say(i, '테두리', v)
    if (/dashed|dotted/.test(v)) say(i, '점선', v)
    if (p === 'border-radius' && /\b(999+|100)px/.test(v)) say(i, '알약 모양', v)
    if (p === 'border-radius' && /(?<![\w.(-])\d*[1-9]\d*px/.test(v)) say(i, '모서리 값은 토큰으로', v)
    if (p === 'font-size' && /^\d/.test(v)) say(i, '글자 크기는 토큰으로', v)
    if (/^(padding|margin|gap|row-gap|column-gap)/.test(p)) for (const n of v.matchAll(/(?<![\w.])-?(\d+(?:\.\d+)?)px/g)) if (n[1] % 4) say(i, '간격은 4의 배수', v)
    if (/gradient\(/.test(v)) say(i, '그라데이션', v)
    if (!p.startsWith('--') && /#[0-9A-Fa-f]{3,8}\b/.test(v) && !/url\(/.test(v)) say(i, '색은 토큰으로', `${p}: ${v}`)
  }
}
console.log(bad ? `어긋난 곳 ${bad}건` : '디자인 규칙 통과')
process.exit(bad ? 1 : 0)
