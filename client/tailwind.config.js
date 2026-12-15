/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    screens: {
      'xs':  '360px',
      'sm':  '640px',
      'md':  '768px',
      'lg':  '1024px',
      'xl':  '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
      '4xl': '2560px'
    },
    extend: {
      fontFamily: {
        pretendard: ['"Pretendard Variable"', '"Pretendard"']
      },
      colors: {
        // 배경 순백. 섹션 구분은 파란기 도는 쿨그레이. 웜 계열 전면 금지
        page: '#FFFFFF',       // 페이지 배경. 로캐모아판 tokens.css surface
        section: '#F1F6FF',    // 섹션 구분. sea-50
        bg: {
          card: '#FFFFFF',     // 카드 표면. 순백
          mute: '#E1ECFF'      // 눌린 톤. sea-100
        },
        text: {
          pri: '#0B1B33',
          strong: '#062A66',
          sec: '#3A4A63',
          meta: '#4A5A75',
          ter: '#6A7890'
        },
        // 묵호 바다 파랑 주색. tokens.css sea-600
        primary: {
          DEFAULT: '#0062F0',
          hover: '#0047B3',
          soft: '#E1ECFF',
          // 푸터와 어두운 면. sea-700, sea-900
          deep: '#0047B3',
          deeper: '#062A66'
        },
        // 등대 빨강 강조색. 묵호등대 지붕 색. 행동과 받은 도장
        accent: {
          DEFAULT: '#D7261F',
          hover: '#B51D17',
          soft: '#FFE3E1'
        },
        beak: { DEFAULT: '#FFC61A', soft: '#FFF3C7' },
        night: { DEFAULT: '#081633', 700: '#12284F' },
        border: {
          sub: '#E1ECFF',
          def: '#CFDAEA'
        }
      },
      boxShadow: {
        // 배경이 톤을 가지므로 그림자는 거들 뿐. 아주 옅게
        card: '0 1px 2px rgba(6,42,102,0.04)',
        // 카드 깊이. 1px 링 + 근접 그림자 + 확산 그림자 3겹. 보더 대신 깊이를 만든다
        depth: '0 0 0 1px rgba(6,42,102,0.05), 0 1px 2px -1px rgba(6,42,102,0.06), 0 2px 6px 0 rgba(6,42,102,0.04)',
        'depth-hover': '0 0 0 1px rgba(6,42,102,0.07), 0 2px 4px -1px rgba(6,42,102,0.08), 0 6px 16px 0 rgba(6,42,102,0.07)',
        // 떠 있는 요소. 챗봇 fab 와 플랜 카드
        float: '0 2px 4px -1px rgba(6,42,102,0.10), 0 8px 20px -4px rgba(6,42,102,0.18)',
        'float-hover': '0 4px 8px -2px rgba(6,42,102,0.12), 0 14px 30px -6px rgba(6,42,102,0.24)'
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '12px',
        xl: '16px',
        '2xl': '24px'
      },
      spacing: {
        18: '72px'
      },
      maxWidth: {
        page: '1400px',
        wide: '1600px',
        text: '720px'
      }
    }
  },
  plugins: []
}
