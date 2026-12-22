import { STATION } from './data'

const Z = 16
const tx = (lon) => ((lon + 180) / 360) * 2 ** Z
const ty = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z }

export default function MukhoMap({ places, got, nextId, here }) {
  const pts = [...places.map((p) => p.pos), STATION]
  const lat = pts.map((p) => p[0]), lon = pts.map((p) => p[1])
  const pad = 0.0022
  const x0 = tx(Math.min(...lon) - pad), x1 = tx(Math.max(...lon) + pad)
  const y0 = ty(Math.max(...lat) + pad), y1 = ty(Math.min(...lat) - pad)
  const T = 256, W = (x1 - x0) * T, H = (y1 - y0) * T
  const tiles = []
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let y = Math.floor(y0); y <= Math.floor(y1); y++) tiles.push([x, y])
  const pc = ([a, o]) => [((tx(o) - x0) * T / W) * 100, ((ty(a) - y0) * T / H) * 100]
  const [sx, sy] = pc(STATION)
  return (
    <figure className="lm-map" style={{ aspectRatio: `${W} / ${H}` }}>
      <div className="lm-map__tiles" aria-hidden="true">
        {tiles.map(([x, y]) => (
          <img key={x + '-' + y} alt="" loading="lazy" src={`https://tile.openstreetmap.org/${Z}/${x}/${y}.png`}
            style={{ left: `${((x - x0) * T / W) * 100}%`, top: `${((y - y0) * T / H) * 100}%`, width: `${(T / W) * 100}%`, height: `${(T / H) * 100}%` }} />
        ))}
      </div>
      <span className="lm-pin lm-pin--station" style={{ left: `${sx}%`, top: `${sy}%` }}><b>역</b><em>묵호역</em></span>
      {places.map((p, i) => {
        const [x, y] = pc(p.pos), on = !!got[p.id], nx = p.id === nextId
        return (
          <span key={p.id} className={`lm-pin${on ? ' lm-pin--on' : ''}${nx ? ' lm-pin--next' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
            <b style={on ? { background: p.color, borderColor: p.color } : { borderColor: p.color, color: p.color }}>{i + 1}</b><em>{p.name.replace(' 스카이밸리', '')}</em>
          </span>
        )
      })}
      {here && (() => { const [hx, hy] = pc(here); return hx >= 0 && hx <= 100 && hy >= 0 && hy <= 100 ? <span className="lm-here" style={{ left: `${hx}%`, top: `${hy}%` }} aria-label="현재 위치" /> : null })()}
      <figcaption>지도 © OpenStreetMap 기여자</figcaption>
    </figure>
  )
}

