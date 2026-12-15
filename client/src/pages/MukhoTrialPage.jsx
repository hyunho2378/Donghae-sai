import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Check, Gift, Nfc } from 'lucide-react'

// 로캐모아 묵호 시범판. 묵호갈매가 묵호권 다섯 곳 도장과 완주 보상, 현장 설문을 안내한다
const PLACES = [
  { id: 'alley', name: '논골담길', stamp: '골목 도장', img: '/images/places/nongol-damgil.jpg',
    say: '갈림길에서는 등대 쪽 오르막이에요. 벽화 끝에서 바다가 보여요.' },
  { id: 'light', name: '묵호등대', stamp: '등대 도장', img: '/images/places/mukho-lighthouse.jpg',
    say: '제 모자랑 똑같죠? 등대 앞에서 같이 사진 찍어요.' },
  { id: 'sky', name: '도째비골 스카이밸리', stamp: '하늘길 도장', img: '/images/places/dokkaebi-skyvalley.jpg',
    say: '스카이워크 끝에 서면 발아래가 바다예요. 월요일은 쉬어요.' },
  { id: 'port', name: '묵호항', stamp: '저녁 도장', img: '/images/places/mukho-port.jpg',
    say: '오늘 밤은 묵호항에서 먹고 등대 야경을 봐요.' },
  { id: 'stay', name: '제휴 숙소', stamp: '하룻밤 도장', img: null,
    say: '내일 아침 8시에는 어달 해변 산책길을 알려 드릴게요. 잘 자요.' }
]

const GOAL = 3
const KEY = 'locamoa-mukho-trial'

const QUESTIONS = [
  { id: 'q1', text: '묵호갈매가 묵호와 어울린다고 느끼시나요', type: 'scale' },
  { id: 'q2', text: '다음 장소 안내를 보고 실제로 다음 장소에 가셨나요', type: 'choice', options: ['예', '아니요'] },
  { id: 'q3', text: '오늘 동해에서 하룻밤 묵을 계획이 있으신가요', type: 'choice', options: ['예', '아니요', '고민 중'] },
  { id: 'q4', text: '저녁과 아침 코스 안내가 숙박 결정에 도움이 되었나요', type: 'scale' },
  { id: 'q5', text: '완주 보상으로 받고 싶은 굿즈를 골라 주세요', type: 'choice',
    options: ['아크릴 키링', '엽서', '스티커', '아크릴 스탠드', '냉장고 자석', '인형 키링'] },
  { id: 'q6', text: '묵호를 다시 찾을 의향이 있으신가요', type: 'scale' }
]

function load() {
  try { return JSON.parse(window.localStorage.getItem(KEY)) || { got: [], answers: {}, sent: false } }
  catch { return { got: [], answers: {}, sent: false } }
}

function Bubble({ children, img = '/images/character/galmae-main.png' }) {
  return (
    <div className="flex items-end gap-3">
      <img src={img} alt="묵호갈매" className="w-[76px] h-[76px] shrink-0 object-contain" />
      <p className="flex-1 rounded-2xl rounded-bl-md bg-primary-soft px-4 py-3
                    font-pretendard font-medium text-[15px] leading-relaxed text-text-pri break-keep">
        {children}
      </p>
    </div>
  )
}

function Tabs({ step, setStep, unlocked }) {
  const items = [['stamp', '도장'], ['reward', '완주 보상'], ['survey', '설문']]
  return (
    <nav className="mt-6 grid grid-cols-3 rounded-xl bg-bg-mute p-1" aria-label="시범 화면">
      {items.map(([id, label]) => (
        <button key={id} type="button" onClick={() => setStep(id)}
          className={`min-h-11 rounded-lg font-pretendard font-bold text-[14px]
                      ${step === id ? 'bg-white text-text-pri shadow-card' : 'text-text-sec'}`}>
          {label}{id === 'reward' && unlocked ? ' 열림' : ''}
        </button>
      ))}
    </nav>
  )
}

function StampStep({ got, toggle, last }) {
  const lastPlace = PLACES.find((p) => p.id === last)
  const next = PLACES.find((p) => !got.includes(p.id))
  return (
    <section className="mt-6">
      <Bubble>
        {lastPlace ? `${lastPlace.stamp} 받았어요! ` : ''}
        {next ? `다음은 ${next.name}. ${next.say}` : '다섯 곳을 모두 모았어요. 완주 보상을 받아 가세요.'}
      </Bubble>
      <p className="mt-6 font-pretendard font-bold text-[15px] text-text-pri tabular-nums">
        모은 도장 <span className="text-accent">{got.length}</span> / {PLACES.length}
      </p>
      <ul className="mt-3 grid gap-3">
        {PLACES.map((p) => {
          const on = got.includes(p.id)
          return (
            <li key={p.id}>
              <button type="button" onClick={() => toggle(p.id)} aria-pressed={on}
                className={`w-full flex items-center gap-3 rounded-2xl border-2 p-2 text-left
                            ${on ? 'border-primary bg-primary-soft' : 'border-border-def bg-white'}`}>
                {p.img
                  ? <img src={p.img} alt={p.name} className="w-[72px] h-[72px] rounded-xl object-cover shrink-0" />
                  : <img src="/images/character/galmae-v4.png" alt="" className="w-[72px] h-[72px] rounded-xl bg-bg-mute object-contain shrink-0" />}
                <span className="flex-1 min-w-0">
                  <span className="block font-pretendard font-bold text-[16px] text-text-pri">{p.name}</span>
                  <span className="block font-pretendard font-medium text-[13px] text-text-sec">{p.stamp}</span>
                </span>
                <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0
                                  ${on ? 'bg-primary text-white' : 'bg-bg-mute text-text-ter'}`}>
                  {on ? <Check size={22} strokeWidth={3} /> : <Nfc size={20} />}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function RewardStep({ count, setStep }) {
  const open = count >= GOAL
  return (
    <section className="mt-6">
      <Bubble img={open ? '/images/character/galmae-v3.png' : '/images/character/galmae-main.png'}>
        {open ? '완주 축하해요! 안내 자리에서 이 화면을 보여 주세요.' : `도장 ${GOAL}개부터 보상이 열려요. 지금 ${count}개예요.`}
      </Bubble>
      <div className={`mt-6 rounded-2xl border-2 p-5 text-center ${open ? 'border-primary' : 'border-border-def opacity-60'}`}>
        <Gift size={28} className="mx-auto text-accent" />
        <h2 className="mt-2 font-pretendard font-bold text-[22px] text-text-pri">묵호갈매 스티커</h2>
        <img src="/images/goods-locamoa/sticker.jpg" alt="묵호갈매 스티커"
          className="mt-4 w-full aspect-[4/3] rounded-xl object-cover" />
        <p className="mt-4 font-pretendard font-bold text-[15px] text-text-pri">수령 장소 도째비골 스카이밸리 매표소 앞</p>
        <p className="mt-1 font-pretendard font-medium text-[14px] text-text-sec">시범 운영일 13:00~18:00</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <img src="/images/goods-locamoa/keyring.jpg" alt="묵호갈매 아크릴 키링" className="w-full aspect-square rounded-xl object-cover" />
        <img src="/images/goods-locamoa/postcard.jpg" alt="묵호갈매 엽서" className="w-full aspect-square rounded-xl object-cover" />
      </div>
      <button type="button" onClick={() => setStep('survey')}
        className="mt-5 w-full min-h-12 rounded-xl bg-accent text-white font-pretendard font-bold text-[16px]">
        설문하고 받기
      </button>
    </section>
  )
}

function SurveyStep({ answers, setAnswer, sent, send }) {
  const done = QUESTIONS.every((q) => answers[q.id])
  if (sent) {
    return (
      <section className="mt-6">
        <Bubble img="/images/character/galmae-v3.png">고마워요! 묵호에서 또 만나요.</Bubble>
      </section>
    )
  }
  return (
    <section className="mt-6">
      <Bubble>여섯 문항이면 끝나요. 이름은 묻지 않아요.</Bubble>
      <ol className="mt-6 grid gap-6">
        {QUESTIONS.map((q, i) => {
          const opts = q.type === 'scale' ? ['1', '2', '3', '4', '5'] : q.options
          return (
            <li key={q.id}>
              <p className="font-pretendard font-bold text-[16px] leading-snug text-text-pri break-keep">
                {i + 1}. {q.text}
              </p>
              {q.type === 'scale' && (
                <div className="mt-1 flex justify-between font-pretendard text-[12px] text-text-meta">
                  <span>전혀 아님</span><span>매우 그렇다</span>
                </div>
              )}
              <div className={`mt-2 grid gap-2 ${q.type === 'scale' ? 'grid-cols-5' : 'grid-cols-2'}`}>
                {opts.map((o) => (
                  <button key={o} type="button" onClick={() => setAnswer(q.id, o)} aria-pressed={answers[q.id] === o}
                    className={`min-h-11 rounded-xl border-2 font-pretendard font-bold text-[14px]
                                ${answers[q.id] === o ? 'border-primary bg-primary text-white' : 'border-border-def bg-white text-text-pri'}`}>
                    {o}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
      <button type="button" disabled={!done} onClick={send}
        className="mt-8 w-full min-h-12 rounded-xl bg-accent text-white font-pretendard font-bold text-[16px] disabled:opacity-40">
        제출
      </button>
    </section>
  )
}

export default function MukhoTrialPage() {
  const [params, setParams] = useSearchParams()
  const step = ['stamp', 'reward', 'survey'].includes(params.get('step')) ? params.get('step') : 'stamp'
  const setStep = (s) => setParams({ step: s })
  const [state, setState] = useState(load)
  const [last, setLast] = useState(null)

  useEffect(() => { window.localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  const toggle = (id) => {
    setState((s) => {
      const has = s.got.includes(id)
      if (!has) setLast(id)
      return { ...s, got: has ? s.got.filter((g) => g !== id) : [...s.got, id] }
    })
  }

  return (
    <div className="page-enter container-page max-w-[560px] py-8">
      <Helmet><title>묵호 도장 여행 | 동해사이</title></Helmet>
      <h1 className="type-page-title text-text-pri">묵호 도장 여행</h1>
      <Tabs step={step} setStep={setStep} unlocked={state.got.length >= GOAL} />
      {step === 'stamp' && <StampStep got={state.got} toggle={toggle} last={last} />}
      {step === 'reward' && <RewardStep count={state.got.length} setStep={setStep} />}
      {step === 'survey' && (
        <SurveyStep answers={state.answers} sent={state.sent}
          setAnswer={(k, v) => setState((s) => ({ ...s, answers: { ...s.answers, [k]: v } }))}
          send={() => setState((s) => ({ ...s, sent: true }))} />
      )}
      <p className="mt-10 border-t border-border-def pt-4 font-pretendard font-medium text-[13px] text-text-meta">
        캐릭터 묵호갈매 제작 로캐모아<br />문의 ekjjodia@naver.com
      </p>
      <Link to="/pass" className="sr-only">내 패스</Link>
    </div>
  )
}
