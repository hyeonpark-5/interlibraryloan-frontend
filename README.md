# 상호대차 프론트엔드

서울시교육청 소속 공공도서관 사이의 상호대차 서비스 화면입니다. 이용자용 화면(`/`)과 사서용 화면(`/staff`)이 한 앱에 들어 있습니다.

## 기술

React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query

## 실행

```bash
npm install
npm run dev
```

화면은 `http://localhost:5173`에서 뜹니다. 백엔드의 CORS 설정이 이 주소를 허용하므로 포트를 바꾸지 않습니다.

백엔드는 기본으로 `http://localhost:8080`을 봅니다. 다른 주소를 쓰려면 `.env.local`에 `VITE_API_BASE_URL`을 적습니다.

## 폴더

| 경로 | 내용 |
|---|---|
| `src/app` | 라우터, 쿼리 클라이언트 |
| `src/layouts` | 이용자용, 사서용 화면 틀 |
| `src/pages` | 화면 |
| `src/lib/api` | API 클라이언트와 요청·응답 타입 |
| `src/index.css` | 디자인 토큰 (색, 글꼴) |
