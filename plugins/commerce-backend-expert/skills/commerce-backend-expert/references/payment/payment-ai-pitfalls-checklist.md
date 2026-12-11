# 결제 구현 체크리스트

- id: payment-ai-pitfalls-checklist
- domain: payment
- category: checklist
- severity: info
- status: active
- reviewLevel: unreviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: not-recorded
- lastReviewedAt: not-recorded
- changeNote: not-recorded
- jurisdiction: KR

## 요약

결제 구현 완료 후 반드시 점검할 체크리스트

## 적용 조건

- 결제 승인·취소·환불·웹훅 구현을 마친 뒤 완료 전에 누락을 점검한다.

## 적용하지 않는 조건

- 체크 항목은 근거 규칙을 대체하지 않는다. 항목의 조건과 예외는 `payment-status-machine`·`webhook-handling`·`network-cancellation`·`payment-idempotency`·`payment-cash-receipt`·`commerce-withdrawal-refund`·`payment-billing-key`·`payment-escrow`·`payment-kakaopay-online`에서 확인한다.
- 체크리스트 통과는 실제 DB·PG·사업 정책을 검증한 결과가 아니다.

## 전제

- 점검할 코드와 테스트, PG의 웹훅·조회·취소 계약을 확인할 수 있다.

## 검토 체크리스트

- [ ] 결제 상태 머신의 모든 전이에 가드 조건이 정의됐는가?
- [ ] 미확정 결제 시도를 검증된 웹훅·조회·대사로 확정하는가?
- [ ] 잘못된 전이 시도에 적절한 예외를 반환하는가?
- [ ] 웹훅 성공 응답 전에 계약상 필요한 검증과 내구성 있는 저장이 완료되는가?
- [ ] 이벤트별 서명·secret 또는 인증된 조회 검증이 계약에 맞는가?
- [ ] 웹훅 중복 수신 방어 (멱등성 처리)가 있는가?
- [ ] 외부 승인 전 결제 가능한 주문의 활성 시도를 원자적으로 선점하는가?
- [ ] 결제사업자의 멱등성 지원 여부를 확인하고 공식 계약에 맞게 사용하는가?
- [ ] 망취소 상황 (응답 타임아웃) 처리 로직이 있는가?
- [ ] 부분 취소 시 쿠폰/포인트 환불 금액을 역산하는가?
- [ ] 정산 완료 후 환불의 공제·출금 절차가 계약에 맞는가?
- [ ] 동일 결제 시도의 재전송과 명시적인 새 결제 시도를 구분하는가?
- [ ] 동시 결제 요청에 낙관락(@Version) 또는 상태 CAS 처리가 있는가?
- [ ] 환불 요청 전 허용 상태와 잔여 환불 가능액·처리 중 금액을 원자적으로 검증하는가?
- [ ] 같은 결제의 다른 거래와 동일 거래를 알리는 복수 이벤트를 구분하는가?
- [ ] 같은 환불 업무키를 재시도에도 유지하고, 요청 지문이 다른 요청은 거부하는가?
- [ ] 환불의 미확정 결과를 인증된 조회·검증된 웹훅으로 확인하고 취소·보상도 멱등하게 처리하는가?
- [ ] 현금성 결제의 현금영수증 발급 근거·기한·정정 이력을 추적하는가?
- [ ] 청약철회 환급 기한(반환받은 날부터 3영업일)과 결제업자 청구 정지·취소 요청을 처리하는가?
- [ ] 빌링키와 PG 고객 식별자를 유추할 수 없는 값으로 만들고 암호화 저장하며 해지 시 삭제하는가?
- [ ] 에스크로 주문의 운송장 등록·구매 확인 기한을 추적하고 지급 확정 뒤에만 정산하는가?
- [ ] 카카오페이 연동에서 TID를 결제창 이동 전에 저장하고, 정기 결제 타임아웃 시 같은 회차를 자동 재청구하지 않으며, 해지 시 SID를 비활성화하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/payment.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 토스페이먼츠 — 결제 상태와 취소 API

- source: https://docs.tosspayments.com/reference
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 토스의 상태·조회·부분취소 계약 참고다. 내부 환불 한도·배부 정책이나 다른 PG를 검증한 기록은 아니다.

### 토스페이먼츠 — 웹훅 연결과 재전송 정책

- source: https://docs.tosspayments.com/guides/v2/webhook
- type: official-documentation
- sourceVersion: v2
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 열람한 v2 문서는 10초 이내 HTTP 200 응답과 실패 시 최대 7회 재전송을 안내한다. 토스페이먼츠에 한정한 참고이며 다른 PG에 같은 코드를 강제하지 않는다. 짧은 동기 처리·비동기 분리는 내부 설계 판단이고 이벤트별 인증·실제 PG 동작을 검증한 기록은 아니다.

### 토스페이먼츠 — 멱등키 헤더

- source: https://docs.tosspayments.com/reference/using-api/authorization
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 토스의 키 규격·유효기간·요청 범위 참고다. 내부 업무키와 미확정 거래 대사는 별도 설계다.

## 태그

- checklist
- pitfalls
- review
- payment

## 검색 표현

- 결제 체크리스트
- 결제 점검표
- payment checklist
