// 동해사이 전용 아이콘. 24 격자, 선 1.6, 둥근 끝. 선택된 메뉴는 면을 채운 모양으로 바뀐다
const S = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
)
const FILL = { fill: 'currentColor', stroke: 'currentColor' }
const CUT = { stroke: 'var(--cut)' }

export const NewChat = () => <S><path d="M11.5 4.5H8A3.5 3.5 0 0 0 4.5 8v8A3.5 3.5 0 0 0 8 19.5h8a3.5 3.5 0 0 0 3.5-3.5v-3.5" /><path d="M17.6 3.9a1.77 1.77 0 0 1 2.5 2.5l-7.3 7.3-3.2.7.7-3.2z" /></S>
export const SideToggle = () => <S><rect x="3.5" y="4.5" width="17" height="15" rx="4" /><path d="M9.5 4.5v15" /></S>
export const Menu = () => <S><path d="M4.5 8.5h15M4.5 15.5h9" /></S>
// 바다 위로 뜨는 해
export const Today = ({ on }) => <S><path d="M7 13.2a5 5 0 0 1 10 0z" {...(on ? FILL : {})} /><path d="M12 4v1.7M5.2 6.9l1.2 1.2M18.8 6.9l-1.2 1.2M3.5 17.2c1.4 0 1.4 1.1 2.8 1.1s1.4-1.1 2.9-1.1 1.4 1.1 2.8 1.1 1.4-1.1 2.8-1.1 1.4 1.1 2.9 1.1 1.4-1.1 2.8-1.1" /></S>
// 등대가 새겨진 소인
export const Stamp = ({ on }) => <S><circle cx="12" cy="12" r="8.4" {...(on ? FILL : {})} /><g {...(on ? CUT : {})}><path d="M10.7 10.6 10 16.2h4l-.7-5.6zM10.5 10.6V9L12 7.4 13.5 9v1.6M8.4 16.2h7.2" /></g></S>
// 접힌 지도 위의 위치 표시
export const MapPin = ({ on }) => <S><path d="M12 14.6s4.7-4 4.7-7.2a4.7 4.7 0 0 0-9.4 0c0 3.2 4.7 7.2 4.7 7.2z" {...(on ? FILL : {})} /><circle cx="12" cy="7.4" r="1.4" {...(on ? CUT : {})} /><path d="M7.2 12.9 3.8 14.2v6l5.4-2 5.6 2 5.4-2v-6l-3.4-1.2" /></S>
export const Share = () => <S><path d="M12 14.4V3.8M8.3 7.3 12 3.6l3.7 3.7" /><path d="M8 10.4H7A2.5 2.5 0 0 0 4.5 12.9v4.6A2.5 2.5 0 0 0 7 20h10a2.5 2.5 0 0 0 2.5-2.5v-4.6a2.5 2.5 0 0 0-2.5-2.5h-1" /></S>
export const Send = () => <S><path d="M12 19V5.4M6.2 11.2 12 5.4l5.8 5.8" /></S>
export const Stop = () => <S><rect x="7" y="7" width="10" height="10" rx="2" {...FILL} /></S>
export const Plus = () => <S><path d="M12 5.5v13M5.5 12h13" /></S>
export const Close = () => <S><path d="m6.5 6.5 11 11M17.5 6.5l-11 11" /></S>
export const Chevron = () => <S><path d="m9.5 6 6 6-6 6" /></S>
export const Copy = () => <S><rect x="8.5" y="8.5" width="11" height="11" rx="2.8" /><path d="M15.5 5.6a1.9 1.9 0 0 0-1.6-1.1H7.3a2.8 2.8 0 0 0-2.8 2.8v6.6c0 .7.4 1.3 1.1 1.6" /></S>
export const Check = () => <S><path d="m5.5 12.6 4.2 4.2 8.8-9.3" /></S>
export const Retry = () => <S><path d="M19.4 13.2A7.5 7.5 0 1 1 17.6 7l1.9 1.9" /><path d="M19.6 4.6v4.3h-4.3" /></S>
export const Good = ({ on }) => <S><path d="M8 10.6 11.2 4a2.1 2.1 0 0 1 2.3 2.6l-.7 3.1h4.5a2.1 2.1 0 0 1 2 2.6l-1.3 5.4a2.6 2.6 0 0 1-2.5 2H8z" {...(on ? FILL : {})} /><path d="M8 10.6H5v9.1h3" /></S>
export const Bad = ({ on }) => <S style={{ transform: 'rotate(180deg)' }}><path d="M8 10.6 11.2 4a2.1 2.1 0 0 1 2.3 2.6l-.7 3.1h4.5a2.1 2.1 0 0 1 2 2.6l-1.3 5.4a2.6 2.6 0 0 1-2.5 2H8z" {...(on ? FILL : {})} /><path d="M8 10.6H5v9.1h3" /></S>
export const Locate = () => <S><path d="M19.8 4.2 4.2 10.7l7 2.1 2.1 7z" /></S>
export const Clock = () => <S><circle cx="12" cy="12" r="8" /><path d="M12 7.6V12l2.8 1.8" /></S>
export const Survey = () => <S><path d="M7.5 4.5h9A2.5 2.5 0 0 1 19 7v10a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17V7a2.5 2.5 0 0 1 2.5-2.5z" /><path d="m8.3 9.2 1 1 1.7-1.9M13.6 9.4h2.2M8.3 14.6l1 1 1.7-1.9M13.6 14.8h2.2" /></S>
export const Save = () => <S><path d="M12 4v10.4M8.3 10.8l3.7 3.7 3.7-3.7M5 19.5h14" /></S>
export const Trash = () => <S><path d="M4.8 7h14.4M9.5 7V5.6c0-.7.5-1.1 1.1-1.1h2.8c.6 0 1.1.4 1.1 1.1V7M6.5 7l.8 10.6a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9L17.5 7" /></S>
