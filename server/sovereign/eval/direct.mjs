import { prepare } from '../answer.mjs'
for (const q of process.argv.slice(2)) { const p = prepare({ message: q, scope: 'mukho' }); console.log(`# ${q} [${p.route}/${p.type}]\n${p.route === 'answer' ? p.hits.map((h) => h.name).join(', ') : p.text}\n`) }
