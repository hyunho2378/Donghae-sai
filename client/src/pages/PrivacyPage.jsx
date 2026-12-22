import { Helmet } from 'react-helmet-async'
import { BRAND_HEX } from '../lib/designTokens'

// 실제 동작과 같은 내용만 적는다. 기능이 바뀌면 이 글도 함께 고친다
const SECTIONS = [
  { title: '1. 받는 정보', body: '회원 가입과 결제를 운영하지 않아요. 비밀번호와 카드번호, 주민등록번호를 받지 않아요. 둘러보기에 적은 이름과 담아 둔 장소는 이 기기에만 저장돼요.' },
  { title: '2. AI와 나눈 대화', body: '운영 시간과 요금, 주소처럼 값이 정해진 질문은 이 기기 안에서 답해요. 코스와 이야기 질문은 답변 서버로 보내요. 보내기 전에 전화번호와 주민등록번호, 카드번호, 이메일, 여권번호를 가려요. 서버는 질문과 답변의 글을 저장하지 않고 글자 수와 처리 시간만 남겨요.' },
  { title: '3. 기기에 남는 대화', body: '대화는 이 기기의 브라우저에 30일 동안 남아요. 내 여행 화면에서 바로 지울 수 있어요. 여러 사람이 쓰는 기기라면 쓴 뒤에 지워 주세요.' },
  { title: '4. 위치', body: '위치는 직접 켰을 때만 써요. 좌표는 기기 안에서 가까운 장소 이름으로 바꾸고 서버로 보내지 않아요.' },
  { title: '5. 다른 회사의 화면', body: '지도를 열면 구글 지도와 OpenStreetMap에 접속 주소가 전달돼요. 길찾기를 누르면 카카오맵으로 옮겨 가요.' },
  { title: '6. 설문', body: '설문은 이름과 연락처 없이 고른 답과 도장 수, 낸 시각만 모아요.' }
]

const SECTION = 'container-page'

export default function PrivacyPage() {
  return (
    <div className="page-enter">
      <Helmet>
        <title>개인정보처리방침 | 동해사이</title>
        <meta name="description" content="동해사이 개인정보처리방침. 팀 루시드가 만드는 동해 여행 안내 시제품." />
        <meta name="theme-color" content={BRAND_HEX.primary} />
      </Helmet>

      <div className={`${SECTION} pt-10 lg:pt-16 pb-16 lg:pb-24`}>
        <h1 className="type-page-title text-text-pri">
          개인정보처리방침
        </h1>
        <p className="mt-3 font-pretendard font-normal text-[14px] md:text-[15px] text-text-sec leading-relaxed">
          동해사이는 팀 루시드가 만드는 동해 여행 안내 시제품이에요.
        </p>

        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.title}>
              <h2 className="type-section-title text-text-pri">
                {s.title}
              </h2>
              <p className="mt-2 font-pretendard font-normal text-[14px] md:text-[15px] text-text-sec leading-relaxed tracking-[-0.01em]">
                {s.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-border-sub">
          <h2 className="type-section-title text-text-pri">
            문의처
          </h2>
          <div className="mt-2 font-pretendard font-normal text-[14px] md:text-[15px] text-text-sec leading-relaxed space-y-1">
            <p>팀 루시드</p>
            <p>이메일 ekjjodia@naver.com</p>
          </div>
        </div>
      </div>
    </div>
  )
}
