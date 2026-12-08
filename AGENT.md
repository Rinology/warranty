# AGENT.md - 퀄리스포츠 제품 등록 및 안전성 진단 캠페인 시스템

## 1. 프로젝트 취지 및 개요
본 프로젝트는 **퀄리스포츠(QUALISPORTS / XTRON)** 제품의:
1. **정품 등록 및 보증 연장** (`product_regist.html`)
2. **등록 내역 및 보증 기간 조회** (`product_check.html`)
3. **안전성 진단 캠페인(무상 예방 점검) 대상 조회 및 예약 접수** (`safety_campaign.html`)

을 제공하는 고객용 웹 프론트엔드 및 서버리스 연동 시스템입니다.
수집된 고객 접수 데이터는 Google Sheets에 저장되며, 이후 AppSheet와 연동해 관리자가 방문 일시 확정, 교체 프레임 매칭, 재고 관리 및 정산까지 처리할 수 있도록 설계되어 있습니다.

---

## 2. 시스템 아키텍처 및 보안 흐름
- **Frontend**: 정적 HTML / CSS / Vanilla JS (Vercel 호스팅, `vercel.json` 보안 헤더 적용)
- **API Proxy**: `api/gas-proxy.js` (Vercel Serverless Function)
  - Origin 검증 (`ALLOWED_ORIGIN` 또는 로컬 개발 환경)
  - IP 기반 Rate Limiting (`@upstash/redis`)
  - Google reCAPTCHA v3 검증 (`x-recaptcha-token` 헤더)
- **Backend**: Google Apps Script (`gas.txt` 참조) + Google Sheets + Google Drive
  - **일반 조회(GET) / 경량 JSON POST**: `api/gas-proxy.js`가 서버 환경변수의 토큰을 붙여 GAS로 프록시.
  - **이미지/파일 업로드가 포함된 POST**: `RegAPI.submitForm` / `RegAPI.submitCampaign`처럼 `action: "getUploadTicket"`으로 서명과 `gasUrl`을 받아 클라이언트에서 GAS로 직접 `FormData` 전송 (`redirect: "follow"`).

---

## 3. 파일 구조
- `index.html`, `warranty.html`: 메인 허브 (정품 등록 / 등록 내역 조회 이동)
- `product_regist.html` + `js/regist.js`, `js/state.js`, `js/ui.js`, `js/validation.js`: 3단계 정품 등록 (약관 동의 → 차대번호 조회 → 구매 정보 및 이미지 업로드)
- `product_check.html` + `js/check.js`: 이름/연락처 기반 등록 내역 조회, 보증기간 표시, 여신거래처 프로모션 링크 및 클릭 로그
- `safety_campaign.html` + `js/campaign_check.js`: 안전성 진단 캠페인 대상 차대번호 조회 → 대상 시 개인정보수집 약관 동의 → 예약 정보 및 이미지 접수 → 예약 내용 클립보드 복사 후 카카오톡 채널 연결
- `js/common.js`: 공통 상수(`API_URL`, `RECAPTCHA_SITE_KEY`), 다크모드 테마, `fetchWithRetry`
- `js/utils.js`: 전화번호 자동 하이픈(`formatPhone`), 이미지 압축(`compressImage`, 최대 너비 800px JPEG), 알림 모달(`showAlert`)
- `js/api.js`: reCAPTCHA 토큰 발급 및 GAS API 호출 래퍼 (`RegAPI`)
- `api/gas-proxy.js`: Vercel 프록시 및 업로드 티켓 발급기
- `gas.txt`: Google Apps Script 백엔드 코드 템플릿 (시트 이름, 컬럼 매핑, 내부 설정값 위치 포함)

---

## 4. Google Sheets 연동 참고
- 사용하는 시트 목록 및 상세 컬럼 구조(열 매핑)는 [gas.txt](file:///c:/Users/taerin/Desktop/Projects_Dev/warranty/gas.txt)를 참고하세요.
- GitHub 공개 저장소 보안을 위해 시트 ID, API 토큰, 내부 거래처 코드 등 민감한 식별자는 본 문서나 프론트엔드 코드에 직접 기록하지 않습니다.

---

## 5. 개발 및 운영 규칙
1. **시트 컬럼 변경 시**: GAS가 `appendRow`로 기록하는 열 순서/개수가 바뀌면 `gas.txt` 및 실제 GAS 스크립트를 함께 수정하고 **새 버전으로 재배포**해야 합니다.
2. **내부 식별자 보안**: 거래처 코드 등 사용자에게 노출할 필요가 없는 내부 식별자는 HTML/JS에 하드코딩하지 않고 GAS 백엔드에서 기본값/매핑으로 처리합니다.
3. **이미지 업로드**: 캠페인/정품등록에서 이미지를 전송할 경우 `Utils.compressImage`로 압축 후 `getUploadTicket` + `FormData` 직접 전송 방식을 사용합니다.
