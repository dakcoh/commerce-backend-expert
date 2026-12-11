# 결제: 주문 상태와 결제 거래 원장을 분리한다

- id: commerce-payment-ledger
- domain: commerce
- category: payment
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 승인·취소 원장 분리, 업무키, UNCERTAIN 대사, 웹훅 중복 방어를 결제 규칙과 교차 검토했다. 서버에 저장한 주문 금액과 승인 금액 대조를 원칙·체크리스트·출처로 추가했다. 실제 PG의 승인 API 금액 검증 방식과 부분 취소 잔액 계약은 미검증이다.
- jurisdiction: KR

## 요약

결제는 성공 여부 한 칸이 아니라 승인, 매입, 취소, 환불 거래의 누적 원장이다.

## 적용 조건

- 결제 승인·매입·취소·환불 거래를 주문 상태와 분리된 누적 원장으로 기록한다.

## 적용하지 않는 조건

- 결제 상태 전이의 가드와 활성 시도 선점은 `payment-status-machine`, 응답 유실 후 조회·대사는 `network-cancellation`, 웹훅 응답 규약은 `webhook-handling`이 다룬다.
- 환불의 라인·수량 점유는 `partial-refund`가 다룬다.

## 전제

- 결제 시도마다 업무키를 영속 저장할 수 있다.
- PG 결제 식별자와 승인·부분 취소별 거래 식별자를 기록할 수 있다.

## 업무 맥락

결제는 PG사와 네트워크를 사이에 둔 외부 거래다.
요청 타임아웃이 실패를 의미하지 않으며, 웹훅은 중복 또는 순서가 뒤바뀌어 도착할 수 있다.

## 반드시 지켜야 할 원칙

- 주문 상태와 payment_transaction 원장을 분리한다.
- 동일 결제 시도의 재전송은 같은 업무키를 사용한다. PG 결제 식별자와 승인·부분 취소별 거래 식별자의 범위를 구분하고 사업자·상점별 고유 범위에 맞는 제약을 둔다.
- 타임아웃은 FAILED가 아니라 결과를 확인해야 하는 UNCERTAIN 상태로 처리한다.
- 결제 요청 전에 주문 번호와 결제 금액을 서버에 저장하고, 승인 요청과 승인 결과의 금액이 서버에 저장한 금액과 같은지 확인한다. 클라이언트가 보낸 금액을 그대로 승인하지 않는다.

## 권장 흐름

- 결제 요청 전에 PENDING 거래를 저장한다.
- 외부 승인 전 활성 시도를 원자적으로 선점한다. PG가 멱등성을 지원하면 공식 계약에 맞게 같은 시도의 키를 전달하고 미지원 시 미확정 요청의 자동 재승인을 피한다.
- 동기 응답과 이벤트별 인증·검증을 마친 웹훅 또는 인증된 조회 결과로 거래 상태를 확정한다.
- 불명확 거래는 조회 API와 스케줄러로 대사한다.
- 가상계좌의 입금 기한 만료 후 통지·입금 취소는 원 거래와 주문·재고 상태를 대사해 수락·환불 등 계약상 절차를 선택한다.

## 기술 구현 참고

- payment_transaction은 요청 지문·허용된 거래 식별자·상태·금액·시각과 결과 요약을 보존한다. 요청/응답 전문의 카드·계좌·인증 secret 등 민감정보는 수집을 최소화하고 로그에 노출하지 않는다.
- 웹훅은 인증·검증과 필요한 상태 반영 또는 내구성 있는 인수를 마친 뒤 제한시간 안에 응답한다. 안전한 짧은 동기 처리를 허용하고 느린 외부 호출·후처리를 분리한다. 이벤트 ID 중복과 동일 업무 효과의 중복 처리를 별도로 방어한다.
- 환불은 원 결제 거래를 참조하는 별도 거래로 기록한다.

## 실패 시나리오

- 사용자 재클릭으로 같은 주문이 두 번 결제된다.
- PG사는 승인했지만 타임아웃 때문에 서비스가 실패로 기록한다.
- 중복 웹훅으로 포인트와 재고가 두 번 처리된다.

## 검토 체크리스트

- [ ] 결제 멱등성 키와 PG 거래 번호 UNIQUE 제약이 있는가?
- [ ] UNCERTAIN 상태와 대사 작업이 있는가?
- [ ] 승인 금액을 클라이언트 값이 아니라 서버에 저장한 주문 금액과 대조하는가?
- [ ] 웹훅 서명 검증과 중복 방어가 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 토스페이먼츠 — 코어 API Payment 객체

- source: https://docs.tosspayments.com/reference
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: Payment 객체가 최초 결제 금액(totalAmount)을 유지하고, 취소 이력 배열(cancels)과 남은 취소 가능 금액(balanceAmount), 부분 취소 상태(PARTIAL_CANCELED)를 따로 둔다는 점을 확인했다. 한 PG의 응답 구조이며 다른 PG나 내부 원장 설계를 입증하지 않는다.

### 토스페이먼츠 — 결제위젯 연동 가이드

- source: https://docs.tosspayments.com/guides/v2/payment-widget/integration
- type: official-documentation
- sourceVersion: v2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-11
- note: 결제를 요청하기 전에 orderId와 amount를 서버에 임시 저장하고, 승인 전에 리다이렉트 쿼리의 amount와 결제 요청에 쓴 금액이 같은지 반드시 확인해 클라이언트의 금액 조작을 막으라는 안내를 확인했다. 한 PG의 연동 가이드이며 다른 PG의 승인 API 검증 방식은 확인하지 않았다.

## 태그

- payment
- ledger
- idempotency
- webhook
- reconciliation
- uncertain

## 검색 표현

- 결제 거래 원장
- 승인 취소 환불 원장
- payment ledger
- payment transaction
