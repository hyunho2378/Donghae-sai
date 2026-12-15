# 동해사이 로캐모아판 디자인시스템 (2026. 12. 16.)

범위: `/mukho` 시범 앱. 토큰 `src/components/ds/tokens.css`, 컴포넌트 `src/components/ds/index.jsx`.

## 색 역할
- 바다(주조): sea-700 #0047B3 상단 바와 진행, sea-600 #0062F0 주 버튼과 선택(흰 글자 대비 5.2), sea-100 #E1ECFF, sea-50 #F1F6FF 바탕
- 등대 빨강(행동과 받은 도장): red-600 #D7261F(흰 글자 대비 5.0), red-100 #FFE3E1
- 부리 노랑(진행 링, 다음 장소, 포커스): beak-400 #FFC61A, 글자는 ink-900만 올림
- 글자: ink-900 #0B1B33, ink-600 #3A4A63, ink-400 #6A7890(보조 아이콘만)
- 밤(1박 코스): night-900 #081633, night-700 #12284F

## 글자
Pretendard. 12, 14, 16, 18, 22, 28px. 굵기 500, 600, 700, 800. 줄 간격 1.4~1.5. 한국어 어절 줄바꿈(keep-all).

## 간격과 모양
간격 4, 8, 12, 16, 20, 24, 32, 40. 반경 8, 12, 16, 24, 원형. 그림자 2단(sh-1 카드, sh-2 보상). 터치 영역 최소 48px, 하단 탭 64px.

## 모션
120ms 누름, 200ms 색, 320ms 도장 찍힘과 시트 올라옴. 움직임 줄이기 설정이면 끔.

## 컴포넌트
TopBar, TabBar, Button(primary, accent, ghost), GullBubble(낮, 밤), ProgressRing, StampSlot, PlaceCard, Sheet, RewardCard, SurveyQuestion, 지도(MukhoMap, 화면 안 정의).

## 화면
도장(말풍선, 진행 링, 도장판, 장소 목록), 지도(묵호역 기준 걸음 시간), 1박 코스(15:00 묵호역 도착부터 다음 날 08:00 어달 해변), 보상(수령 코드), 설문(6문항). `?mode=festival` 무릉제 기간 도장 추가, `?admin=1` 설문 CSV 내려받기. 설문 전송 주소는 `VITE_SURVEY_ENDPOINT`.
