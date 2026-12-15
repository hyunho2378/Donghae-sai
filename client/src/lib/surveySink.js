// 설문 답 모으기. VITE_SURVEY_ENDPOINT(구글 Apps Script 웹앱 주소 등)가 있으면 보내고, 없거나 실패하면 기기에 쌓아 두었다가 다음 접속 때 다시 보낸다
const QUEUE = 'locamoa-mukho-survey-queue'
const ENDPOINT = import.meta.env.VITE_SURVEY_ENDPOINT || ''

function read() { try { return JSON.parse(localStorage.getItem(QUEUE)) || [] } catch { return [] } }
function write(list) { localStorage.setItem(QUEUE, JSON.stringify(list)) }

export async function submitSurvey(row) {
  const item = { ...row, at: new Date().toISOString(), sent: false }
  const list = [...read(), item]
  write(list)
  await flush()
}

export async function flush() {
  if (!ENDPOINT) return
  const list = read()
  for (const item of list.filter((i) => !i.sent)) {
    try {
      await fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(item) })
      item.sent = true
    } catch { break }
  }
  write(list)
}

export function exportCsv() {
  const list = read()
  if (!list.length) return ''
  const keys = Object.keys(list[0])
  return [keys.join(','), ...list.map((r) => keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
}

export function queueSize() { return read().length }
