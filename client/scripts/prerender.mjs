// 빌드 뒤에 주소마다 HTML 을 만든다. 스크립트를 돌리지 않는 검색 로봇과 AI 답변 엔진도 본문과 출처를 읽는다.
// 화면에 있는 내용만 적고, 평점이나 후기처럼 우리에게 없는 값은 구조화 데이터에 넣지 않는다
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { cleanAll } from './public-data.mjs'
import { cards } from '../../server/sovereign/knowledge.mjs'
import { readHours } from '../../server/sovereign/direct.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist')
const SITE = process.env.SITE_URL || 'https://donghae-sai.vercel.app'
const data = (n) => cleanAll(JSON.parse(readFileSync(join(root, 'src/data', n + '.json'), 'utf8')))
const shell = readFileSync(join(dist, 'index.html'), 'utf8')
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
const cut = (t, n = 150) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s }
const p = (t) => (t ? `<p>${esc(t)}</p>` : '')
const list = (l) => `<ul>${l.map(([h, t, d]) => `<li><a href="${h}">${esc(t)}</a>${d ? ` ${esc(d)}` : ''}</li>`).join('')}</ul>`
const org = { '@type': 'Organization', '@id': `${SITE}/#org`, name: '동해사이', url: SITE + '/', logo: `${SITE}/favicon.svg`, description: '팀 루시드가 만드는 동해 여행 안내 시제품' }
const crumbs = (l) => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })

// 첫 주소는 묵호 화면, 옛 사이트 쪽은 모두 /old 아래에 둔다(App.jsx 와 같은 규칙)
const OLD = 'stays|packages|story|journal|about|membership|privacy'
const toOld = (t) => t.replace(new RegExp(`(href="|${SITE})/(${OLD})(?=[/"#])`, 'g'), '$1/old/$2')
const urls = []
function page(at, { title, desc, image, type = 'website', body, graph = [], prio = 0.6 }) {
  const path = new RegExp(`^/(${OLD})(/|$)`).test(at) ? '/old' + at : at
  const url = SITE + path, img = image ? SITE + image : `${SITE}/images/regions/mukho.jpg`
  const head = `<title>${esc(title)}</title>
  <meta data-rh="true" name="description" content="${esc(cut(desc))}" />
  <link rel="canonical" href="${url}" />
  <meta property="og:site_name" content="동해사이" /><meta property="og:locale" content="ko_KR" /><meta data-rh="true" property="og:type" content="${type}" />
  <meta data-rh="true" property="og:title" content="${esc(title)}" /><meta data-rh="true" property="og:description" content="${esc(cut(desc))}" /><meta property="og:url" content="${url}" /><meta data-rh="true" property="og:image" content="${img}" />
  <meta data-rh="true" name="twitter:card" content="summary_large_image" />
  ${ld({ '@context': 'https://schema.org', '@graph': [org, ...graph] })}`
  const html = shell.replace(/\s*<meta name="description"[^>]*>/, '').replace(/<title>[\s\S]*?<\/title>/, () => head)
    .replace('<div id="root"></div>', () => `<div id="root"><main class="pre">${body}</main></div>`)
  const dir = join(dist, path); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'index.html'), toOld(html))
  urls.push([url, prio])
}

const stays = data('stays'), stories = data('stories'), packs = data('packages'), journal = data('journal')
const byId = new Map(cards.map((c) => [c.id, c]))
const DAYS = { 월: 'Monday', 화: 'Tuesday', 수: 'Wednesday', 목: 'Thursday', 금: 'Friday', 토: 'Saturday', 일: 'Sunday' }
// 시간이 하나로 정해진 곳만 구조화 데이터에 넣는다. 계절이나 요일마다 다르면 본문 글로만 남긴다
function hoursLd(c) {
  if (!c?.hours || /절기|평일|주말|마지막|첫째|또는|대략|미운영|실내|부터|브레이크/.test(c.hours)) return undefined
  const m = c.hours.match(/^(?:매일 )?(\d{2}:\d{2})~(\d{2}:\d{2})/); if (!m) return undefined
  const off = readHours(c.hours, { month: 6, weekday: 3, hour: 12, minute: 0 }).off.join(' ')
  const days = Object.entries(DAYS).filter(([k]) => !off.includes(k + '요일')).map(([, v]) => v)
  return [{ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: m[1], closes: m[2] }]
}
const TYPE = { eat: 'Restaurant', stay: 'LodgingBusiness', see: 'TouristAttraction', play: 'TouristAttraction', shop: 'Store' }

page('/old', { title: '동해사이: 하루와 하루 사이, 동해', prio: 0.5, desc: '묵호와 추암, 천곡, 망상, 무릉의 장소를 이어 하루 더 머무는 동해 여행을 안내해요. 여는 시간과 요금, 코스를 바로 알려 드려요.',
  graph: [],
  body: `<h1>동해사이</h1>${p('동해시의 묵호와 추암, 천곡, 망상, 무릉을 이어 하루 더 머무는 여행을 안내해요.')}<h2>권역별 이야기</h2>${list(stories.map((s) => ['/story/' + s.slug, s.title, s.subtitle]))}<h2>여행 코스</h2>${list(packs.filter((x) => x.category === 'course').map((x) => ['/packages/' + x.id, x.name, x.tagline]))}<h2>묵호 도장 여행</h2>${list([['/', '묵호 안내 대화'], ['/stays', '장소 모두 보기']])}` })

// 자주 묻는 내용. 답은 챗봇이 쓰는 값과 같은 카드에서 가져온다
const Q = ['sai-001', 'sai-002', 'sai-003', 'sai-009', 'sai-010', 'sai-014']
const jo = (w) => (((w.charCodeAt(w.length - 1) - 0xac00) % 28) > 0 ? '은' : '는')
const faq = Q.map((i) => byId.get(i)).map((c) => [`${c.name}${jo(c.name)} 몇 시에 열고 요금은 얼마인가요?`, `여는 시간은 ${c.hours.replace(/, 무료주차|, 무료|, 문의 [\d-]+/g, '')}입니다.${c.price ? ` 요금은 ${c.price}입니다.` : ''} 주소는 ${c.address}입니다.`])
page('/', { title: '묵호 도장 여행 | 동해사이', prio: 1, desc: '묵호에서 갈 곳과 먹을 곳, 여는 시간과 요금을 대화로 알려 드려요. 도장 10곳을 이어 걷는 묵호 여행이에요.',
  graph: [{ '@type': 'WebSite', '@id': `${SITE}/#site`, url: SITE + '/', name: '동해사이', inLanguage: 'ko', publisher: { '@id': `${SITE}/#org` } }, { '@type': 'WebPage', '@id': `${SITE}/#page`, url: `${SITE}/`, name: '묵호 도장 여행', inLanguage: 'ko', isPartOf: { '@id': `${SITE}/#site` }, about: Q.slice(0, 4).map((i) => ({ '@id': `${SITE}/stays/${i}#place` })) }],
  body: `<h1>묵호 도장 여행</h1>${p('묵호에서 갈 곳과 먹을 곳, 여는 시간과 요금을 알려 드려요.')}${faq.map(([q, a]) => `<h2>${esc(q)}</h2>${p(a)}`).join('')}${list(stays.filter((s) => s.region === '묵호').map((s) => ['/stays/' + s.id, s.name, s.tagline]))}` })

page('/stays', { title: '로컬 자원 | 동해사이', desc: '추암과 무릉, 천곡, 묵호, 망상의 먹거리와 숙소, 체험, 볼거리를 살펴보세요.', graph: [crumbs([['동해사이', '/'], ['로컬 자원', '/stays']])], prio: 0.8, body: `<h1>로컬 자원</h1>${list(stays.map((s) => ['/stays/' + s.id, s.name, `${s.region || ''} ${s.tagline || ''}`.trim()]))}` })
for (const s of stays) {
  const c = byId.get(s.id), desc = [s.short_description || s.tagline, s.address && `주소 ${s.address}`, c?.hours && `여는 시간 ${c.hours}`].filter(Boolean).join('. ')
  page('/stays/' + s.id, { title: `${s.name} | 동해사이`, desc: desc || `${s.name} 안내`, image: s.main_image, body: `<nav><a href="/stays">로컬 자원</a></nav><h1>${esc(s.name)}</h1>${p(s.long_description || s.short_description)}<dl>${[['주소', s.address], ['여는 시간', c?.hours], ['요금', c?.price]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`,
    graph: [{ '@type': TYPE[s.type] || 'Place', '@id': `${SITE}/stays/${s.id}#place`, name: s.name, url: `${SITE}/stays/${s.id}`, description: cut(s.long_description || s.short_description || s.tagline, 300) || undefined, image: s.main_image ? SITE + s.main_image : undefined, address: s.address ? { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: '강원특별자치도', addressLocality: '동해시', streetAddress: s.address.replace(/^(강원특별자치도|강원)?\s*동해시\s*/, '') } : undefined, isAccessibleForFree: c?.price === '무료' ? true : undefined, openingHoursSpecification: hoursLd(c) }, crumbs([['동해사이', '/'], ['로컬 자원', '/stays'], [s.name, '/stays/' + s.id]])] })
}
page('/packages', { title: '여행 코스 | 동해사이', prio: 0.8, desc: '차 없이 걷는 코스와 차로 도는 코스로 동해에서 하루 더 머무는 여행을 계획하세요.', body: `<h1>여행 코스</h1>${list(packs.map((x) => ['/packages/' + x.id, x.name, x.tagline]))}`, graph: [crumbs([['동해사이', '/'], ['여행 코스', '/packages']])] })
for (const x of packs) {
  const days = (x.itinerary || []).map((d) => [d.title, d.schedule.map((k) => k.activity)])
  page('/packages/' + x.id, { title: `${x.name} | 동해사이`, desc: x.short_description || x.tagline, image: x.main_image, body: `<h1>${esc(x.name)}</h1>${p(x.short_description)}${days.map(([t, l]) => `<h2>${esc(t)}</h2><ol>${l.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>`).join('')}`,
    graph: [x.category === 'course' && { '@type': 'TouristTrip', name: x.name, description: x.short_description || x.tagline, url: `${SITE}/packages/${x.id}`, itinerary: { '@type': 'ItemList', itemListElement: days.flatMap(([, l]) => l).map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a })) } }, crumbs([['동해사이', '/'], ['여행 코스', '/packages'], [x.name, '/packages/' + x.id]])].filter(Boolean) })
}
page('/story', { title: '동해 이야기 | 동해사이', prio: 0.8, desc: '동해의 권역과 사람, 음식과 골목 이야기를 모았어요.', body: `<h1>동해 이야기</h1>${list(stories.map((s) => ['/story/' + s.slug, s.title, s.subtitle]))}`, graph: [crumbs([['동해사이', '/'], ['동해 이야기', '/story']])] })
const article = (path, s, body) => page(path, { title: `${s.title} | 동해사이`, desc: s.subtitle || body[0], image: s.cover_image, type: 'article', prio: 0.7, body: `<article><h1>${esc(s.title)}</h1>${p(s.subtitle)}${body.map(p).join('')}</article>`, graph: [{ '@type': 'Article', headline: cut(s.title, 110), description: s.subtitle, datePublished: s.published_at, inLanguage: 'ko', author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` }, image: s.cover_image ? SITE + s.cover_image : undefined, mainEntityOfPage: SITE + path }] })
for (const s of stories) article('/story/' + s.slug, s, [...s.intro_paragraphs, ...(s.spots || []).map((k) => [k.name, k.address, k.hours].filter(Boolean).join(', '))])
page('/journal', { title: '동해 소식 | 동해사이', desc: '동해의 가게와 장소를 소개해요.', body: `<h1>동해 소식</h1>${list(journal.map((j) => ['/journal/' + j.id, j.title, j.subtitle]))}`, graph: [] })
for (const j of journal) article('/journal/' + j.id, j, [j.body, j.where && `주소 ${j.where}`, j.hours && `여는 시간 ${j.hours}`].filter(Boolean))
page('/about', { title: '브랜드 소개 | 동해사이', desc: '동해사이는 흩어진 장소와 시간과 사람을 잇는 동해 여행 안내예요.', body: `<h1>동해사이 소개</h1>${p('동해사이는 흩어진 장소와 시간과 사람을 잇는 동해 여행 안내예요. 팀 루시드가 만들어요.')}`, graph: [] })
page('/membership', { title: '동해사이 패스 | 동해사이', desc: '스탬프로 완성하는 하룻밤, 동해사이 패스를 소개해요.', body: `<h1>동해사이 패스</h1>${p('도장을 모으며 하루 더 머무는 여행이에요.')}`, graph: [] })
page('/privacy', { title: '개인정보처리방침 | 동해사이', prio: 0.3, desc: '동해사이가 받는 정보와 받지 않는 정보, 지우는 방법을 알려 드려요.', body: '<h1>개인정보처리방침</h1>', graph: [] })
const day = new Date().toISOString().slice(0, 10)
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, n]) => `<url><loc>${u}</loc><lastmod>${day}</lastmod><priority>${n}</priority></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /old/checkout\nDisallow: /old/admin\nDisallow: /old/auth\nDisallow: /old/bookmarks\nDisallow: /old/mypage\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`)
console.log(`정적 페이지 ${urls.length}쪽`)
