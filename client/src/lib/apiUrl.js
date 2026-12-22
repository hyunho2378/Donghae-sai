// 답변 서버 주소. 공개 화면에 주소가 없으면 서버를 부르지 않고 화면 안에서 답한다
export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:3000' : '')
