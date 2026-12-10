# 포인트와 적립금: 잔액보다 원장을 먼저 설계한다

- id: commerce-loyalty-point-ledger
- domain: commerce
- category: loyalty
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Codex (AI 문서 검토)
- lastReviewedAt: 2026-10-24
- changeNote: 원장·사용 가능 잔액·이벤트별 누적 복원 한도를 교차 검토했다. 포인트 만료·복원·법적 성격과 회계 정책은 사업자 검토가 필요하다. 2026-12-10: 적용·비적용·전제 조건을 규칙 본문과 인접 규칙의 범위로 구체화했다(AI 작성, 사람 검토 전).
- jurisdiction: KR

## 요약

포인트는 단순 balance 컬럼이 아니라 적립, 사용, 취소, 만료, 보정 거래의 원장으로 관리한다.

## 적용 조건

- 주문·환불·만료가 사용 가능한 포인트와 원 거래별 복원·회수 수량을 변경한다.

## 적용하지 않는 조건

- 쿠폰·프로모션 할인 금액의 산정과 배부는 `coupon-discount-calculation`·`commerce-promotion-allocation`이 다루며 이 규칙은 포인트 원장만 다룬다.
- 결제 승인·취소·환불 거래의 원장은 `commerce-payment-ledger`가 다룬다.

## 전제

- 포인트 원천과 잔액을 대사하고 동시 사용·환불의 업무 한도를 검증한다.

## 업무 맥락

이커머스 포인트는 고객 혜택이면서 회계와 환불에 영향을 준다.
주문 취소, 부분 환불, 이벤트 적립, 만료 정책이 섞이면 현재 잔액만으로는 왜 그 금액이 되었는지 설명할 수 없다.

## 반드시 지켜야 할 원칙

- 포인트 잔액은 append-only 포인트 거래 원장에서 계산되거나 원장과 대사 가능해야 한다.
- 적립 예정, 사용 예약, 확정 적립, 만료, 취소를 상태로 구분한다.
- 포인트 사용과 환불은 원 주문과 원 포인트 거래를 참조한다.
- 사용 가능 잔액은 양수 요청액·만료·예약을 반영한 원자적 조건부 갱신 또는 잠금으로 보호한다. 요청별 중복 제약만으로 서로 다른 사용 요청의 잔액 경쟁을 막을 수는 없다.
- 누적 복원·회수는 원 거래 총량을 초과하지 않아야 한다. 새 환불 이벤트의 반영액은 원 거래의 미복원·미회수 잔량 안에서 원자적으로 확보한다.

## 권장 흐름

- 주문 결제 시 사용할 포인트를 예약한다.
- 결제 성공 시 사용 확정 거래를 기록한다.
- 구매 확정 또는 정책 기준일에 적립 예정 포인트를 확정한다.
- 취소와 반품 시 환불 이벤트별 사용 포인트 복원과 적립 포인트 회수를 원 거래에 연결한다. 여러 번의 부분 환불을 주문 ID 하나로 중복 제거하지 않는다.
- 원 적립 건별 복원 수량과 만료일을 추적한다. 이미 만료·사용된 포인트의 복원·회수·음수 잔액은 정책 버전에 따라 결정한다.

## 기술 구현 참고

- point_transaction에 userId, type, amount, referenceType, referenceId, expiresAt을 저장한다.
- 사용 가능 잔액 조회에는 만료일과 예약 금액을 반영한다.
- 중복 효과는 업무 범위·환불 이벤트·원 적립 또는 원장 행·처리 종류로 식별해 제약을 둔다. 동일 이벤트 재전송은 한 번만 반영하고 다른 부분 환불 이벤트는 별도로 처리한다.

## 실패 시나리오

- 부분 취소 후 사용 포인트가 과다 복원되어 고객 잔액이 부풀려진다.
- 구매 확정 전 적립 포인트를 바로 사용 가능하게 해 반품 시 회수가 어렵다.
- 포인트 만료 배치가 중복 실행되어 같은 포인트가 두 번 만료된다.

## 검토 체크리스트

- [ ] 포인트 원장과 잔액 projection이 분리되어 있는가?
- [ ] 적립 예정, 사용 예약, 확정, 만료 상태가 구분되는가?
- [ ] 주문 취소와 부분 환불 시 포인트 복원/회수 규칙이 있는가?
- [ ] 사용 잔액과 원 거래별 누적 복원·회수 한도를 원자적으로 검증하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### PostgreSQL — Constraints

- source: https://www.postgresql.org/docs/18/ddl-constraints.html
- type: official-documentation
- sourceVersion: 18
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: UNIQUE·CHECK 등 DB 제약의 기술적 범위만 참고한다. 업무키 설계·회계 정책이나 운영 DB 검증은 별도다.

### AWS Builders Library — Idempotent APIs

- source: https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 요청 식별·파라미터 불일치·재시도의 설계 참고다. 회사 정책이나 특정 PG 보장을 입증하지 않는다.

## 태그

- loyalty
- point
- ledger
- balance
- expiration
- refund

## 검색 표현

- 포인트 사용
- 포인트 복원
- 적립금 원장
