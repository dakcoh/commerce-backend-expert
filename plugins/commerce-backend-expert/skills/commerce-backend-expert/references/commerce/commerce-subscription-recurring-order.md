# 구독과 정기배송: 반복 결제와 반복 주문을 분리한다

- id: commerce-subscription-recurring-order
- domain: commerce
- category: subscription
- severity: medium
- status: active
- reviewLevel: unreviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: not-recorded
- lastReviewedAt: not-recorded
- changeNote: not-recorded
- jurisdiction: KR

## 요약

정기배송은 구독 계약, 회차별 주문, 결제 시도, 배송 스케줄을 각각 추적해야 한다.

## 적용 조건

- 구독 계약에서 회차별 주문과 결제 시도, 배송 스케줄을 반복 생성한다.

## 적용하지 않는 조건

- 결제 승인 중복 방어와 상태 전이는 `duplicate-payment-guard`·`payment-status-machine`, 배치 설계는 `spring-commerce-scheduler-batch`가 다룬다.
- 최초 자동결제 동의 방식과 결제수단 토큰 보관의 법적 요건은 이 규칙이 정하지 않으며 결제사 계약과 법무 검토로 정한다. 이 규칙은 대금 증액·유료 전환 시의 동의·고지 기간만 다룬다.

## 전제

- 구독 계약과 회차별 주문을 분리해 저장할 수 있다.
- 회차 생성 전에 가격·재고·배송 가능 여부·결제수단 유효성을 다시 확인할 수 있다.

## 업무 맥락

구독 커머스는 매월 같은 상품을 자동 주문하지만 가격, 재고, 결제수단, 배송지, 쿠폰 조건이 매 회차 달라질 수 있다.
한 번의 결제 실패가 전체 구독 해지인지 일시 보류인지 정책이 필요하다.

## 반드시 지켜야 할 원칙

- subscription 계약과 recurring order 회차를 분리한다.
- 회차 생성 전 가격, 재고, 배송 가능 여부, 결제수단 유효성을 다시 검증한다.
- 결제 실패, 일시정지, 해지, 건너뛰기 상태를 명확히 구분한다.
- 정기결제 대금 증액이나 무료 제공 후 유료 정기결제 전환은 시행 30일 전까지 일시·변동 전후 가격·결제방법에 대한 소비자 동의를 받고, 취소·해지 조건·방법과 효과를 고지한다(전자상거래법 제13조제6항, 시행령 제20조의2). 동의 기록이 없는 구독에는 인상된 금액으로 청구하지 않는다.

## 권장 흐름

- 구독 계약에 상품·주기·배송지와 자동결제 동의·토큰 참조·적용 정책 버전을 저장한다. 토큰 원문 보존·접근·폐기는 PG 계약과 보안 정책을 따른다.
- 회차 생성 예정일에 견적을 재계산하고 주문 후보를 만든다.
- 결제 성공 시 주문을 확정하고 배송 처리를 시작한다.
- 결제 확정 실패는 계약상 재시도·알림·보류·해지 정책을 적용한다. 미확정 응답은 동일 시도·같은 키로 조회·대사하고 새 시도로 재청구하지 않는다.
- 해지와 회차 생성·청구 경합은 계약상 효력 시점과 조건부 상태 전이로 제어한다. 이미 승인된 청구의 취소·환불 여부와 늦은 승인 보상도 별도로 추적한다.

## 기술 구현 참고

- subscription, subscription_cycle, recurring_payment_attempt를 분리한다.
- 회차 생성 배치는 subscriptionId + cycleNo에 UNIQUE 제약을 둔다.
- 결제수단 토큰 만료와 PG 자동결제 실패 코드를 별도로 처리한다. 빌링키 보관·삭제와 회차 청구는 `payment-billing-key`를 따른다.

## 실패 시나리오

- 배치 중복 실행으로 같은 회차 주문이 두 번 생성된다.
- 가격 변경을 반영하지 않고 오래된 구독 금액으로 결제한다.
- 무료 체험 종료 후 동의 없이 유료 정기결제로 전환해 청구한다.
- 결제 실패 구독의 재고 예약이 해제되지 않는다.

## 검토 체크리스트

- [ ] 구독 계약과 회차별 주문이 분리되어 있는가?
- [ ] 회차 생성이 멱등하고 가격/재고를 재검증하는가?
- [ ] 결제 실패 재시도와 보류 정책이 있는가?
- [ ] 대금 증액·유료 전환 30일 전 동의를 기록하고, 동의 없는 구독에는 증액 금액을 청구하지 않는가?
- [ ] 해지·청구 경합과 미확정 결제 대사, 자동결제 동의·토큰 폐기 경로가 있는가?

## 관련 규칙

- [payment-idempotency](../payment/payment-idempotency.md)
- [network-cancellation](../payment/network-cancellation.md)
- [spring-resilience-retry-timeout](../spring-commerce/spring-resilience-retry-timeout.md)

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제13조제6항, 시행령 제20조의2

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21 / 대통령령 제36900호; 시행 2026-12-01
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 정기결제 대금 증액·유료 전환 시 사전 동의·고지 의무(법 제13조제6항)와 그 기간 30일(시행령 제20조의2) 원문을 확인했다. 시행령 원문은 lsiSeq=292285에 있다. 최초 자동결제 동의 요건은 확인하지 않았다.

## 태그

- subscription
- recurring-order
- billing
- batch
- payment-token
- schedule

## 검색 표현

- 정기배송
- 정기결제
- 구독 주문
- 자동 결제 회차
- subscription billing
