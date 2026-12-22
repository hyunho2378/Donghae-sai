export const Rows = ({ rows }) => <dl className="gx-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{Array.isArray(v) ? v.map((x) => <span key={x}>{x}</span>) : v}</dd></div>)}</dl>
