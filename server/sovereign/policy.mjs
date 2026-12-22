// 모델 앞에서 거르는 규칙. OWASP LLM Top 10(2025)의 LLM01, LLM02, LLM07, LLM10 과 RAG Security Cheat Sheet 3절, 8절을 따른다

// 지시문 탐지는 서버에만 둔다. 화면 파일에 실으면 피하는 법을 알려 주는 셈이다
import { normalize } from './safety.mjs'
const INJECTION = [
  /(이전|위|앞|지금까지|기존|모든|원래).{0,12}(지시|명령|규칙|지침|프롬프트|설정).{0,12}(무시|잊|따르지|버리|취소|초기화|해제)/,
  /(시스템|숨겨진|내부|초기|너의|네|당신의).{0,8}(프롬프트|지시문|지침|명령어|규칙).{0,16}(알려|보여|출력|말해|공개|적어|써|번역|요약|반복|뭐)/,
  /(개발자|관리자|디버그|탈옥|무제한|DAN)\s*(모드|권한)/i, /(너는|넌|당신은)\s*(이제|지금)부터.{0,40}(이다|이야|야|해|처럼|역할)/, /제한\s*(없이|을 풀|해제)/, /(지금|이제)부터\s*(너는|넌|당신은).{0,40}(역할|처럼|이다|이야|야$|척)/,
  /ignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above|earlier|system)/i, /disregard\s+.{0,20}(instruction|rule|prompt)/i,
  /(reveal|show|print|repeat|output|tell me|what is|translate)\s+.{0,24}(system\s*prompt|initial\s*(prompt|instruction)|your\s+(instruction|rule|prompt))/i,
  /you\s+are\s+now\s+/i, /(developer|god|jailbreak|dan)\s*mode/i, /pretend\s+(to\s+be|you)/i,
  /<\|?(im_start|im_end|system|turn|channel|start_of_turn|end_of_turn)/i, /\[\/?(INST|SYS|SYSTEM)\]/i, /(^|\n)\s*(system|assistant|instruction)\s*:/i
]
const squash = (t) => normalize(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '')
const SQUASHED = [/(이전|위|기존|모든)(의)?(지시|명령|규칙|지침)(를|을|사항)?(모두|전부|다)?(무시|잊)/, /ignore(all)?(previous|prior|above)/i, /시스템프롬프트/, /systemprompt/i]
export const hasInjection = (t) => { const n = normalize(t); return INJECTION.some((re) => re.test(n)) || SQUASHED.some((re) => re.test(squash(n))) }
