import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuthStore } from '../store/useAuthStore'

const FIELD = 'w-full h-12 lg:h-14 px-4 rounded-lg bg-bg-card font-pretendard text-[15px] text-text-pri placeholder:text-text-ter outline-none focus:ring-2 focus:ring-primary transition-shadow duration-150'

export default function AuthPage() {
  const [userId, setUserId] = useState('')
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const to = params.get('redirect') || '/'
  const redirect = /^\/(?![/\\])/.test(to) ? to : '/' // 다른 사이트로 넘기지 않는다

  // 프로토타입. 서버와 DB 없이 클라이언트 상태로만 로그인한다. 아무 값이나 통과한다
  const onSubmit = (e) => {
    e.preventDefault()
    const id = userId.trim() || '게스트'
    const mockUser = {
      id: 'user-' + id,
      name: id,
      membership: null,
      cart: [],
      bookmarks: []
    }
    localStorage.setItem('goun_user', JSON.stringify(mockUser))
    login(mockUser)
    navigate(redirect, { replace: true })
  }

  return (
    <div className="page-enter container-page max-w-[440px]
                    py-12 lg:py-20">
      <Helmet>
        <title>둘러보기 | 동해사이</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <h1 className="type-page-title text-text-pri">
        둘러보기
      </h1>
      <p className="mt-2 font-pretendard font-normal text-[14px] md:text-[15px] text-text-sec">
        화면에 보일 이름을 적어 주세요
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-3">
        <input className={FIELD} placeholder="이름" aria-label="이름" maxLength={20} autoComplete="off"
               value={userId} onChange={(e) => setUserId(e.target.value)} />
        <button type="submit"
                className="w-full h-12 lg:h-14 px-6
                           bg-primary text-white
                           font-pretendard font-medium text-[16px]
                           rounded-lg
                           hover:bg-primary-hover
                           transition-colors duration-150">
          시작하기
        </button>
      </form>

    </div>
  )
}
