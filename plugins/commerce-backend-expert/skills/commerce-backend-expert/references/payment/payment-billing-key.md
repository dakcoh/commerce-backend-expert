# 자동결제 빌링키: 키를 결제수단처럼 보호하고 회차 청구를 가맹점이 책임진다

- id: payment-billing-key
- domain: payment
- category: billing
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 고객 식별자·빌링키 보호, 회차 키, 타임아웃 대사, 해지 시 삭제를 확인한 토스페이먼츠 문서 범위와 대조했다. 수정 사항은 없다. PG별 빌링키 유효기간·삭제 API 동작은 미검증이다.
- jurisdiction: KR

## 요약

빌링키는 카드 정보 대신 쓰는 결제 권한이다. 고객 식별자와 함께 유출되지 않게 보호하고, 회차 청구 스케줄·금액 변경·해지는 PG가 아니라 가맹점이 직접 구현하고 기록한다.

## 적용 조건

- 정기결제·구독·후불 청구를 위해 PG에서 빌링키를 발급받아 저장하고 자동결제 승인 API를 호출한다.
- 빌링키 발급·재발급·삭제와 회차별 청구 실패 처리를 설계한다.

## 적용하지 않는 조건

- 구독 계약과 회차 주문의 분리, 대금 증액·유료 전환 시 동의 기간은 `commerce-subscription-recurring-order`가 다룬다.
- 회차 청구 요청의 중복 방지 키 설계는 `payment-idempotency`, 응답 유실 시 대사는 `network-cancellation`이 다룬다.
- PG별 빌링키 형식·유효기간·지원 결제수단은 계약마다 다르므로 이 규칙이 정하지 않는다.

## 전제

- PG와 자동결제(빌링) 추가 계약을 맺었고, 사용할 PG의 빌링키 발급·승인·삭제 API 계약을 확인할 수 있다.
- 빌링키를 저장할 저장소에 암호화와 접근 통제를 적용할 수 있다.

## 판단 근거

토스페이먼츠 레퍼런스는 빌링키가 카드 정보 대신 쓰이고 고객 ID(customerKey)와 연결되며, customerKey를 남이 알면 악용될 수 있으므로 자동 증가 숫자나 이메일·전화번호처럼 유추 가능한 값 대신 UUID 같은 무작위 값을 쓰라고 한다. 같은 가이드는 구독 스케줄은 가맹점이 API로 직접 구축하고, 구독 해지는 다음 결제일에 승인 API를 호출하지 않는 것이며, 쓰지 않는 빌링키는 삭제 API로 지울 수 있다고 설명한다.

## 구현 가이드

- PG에 넘기는 고객 식별자(customerKey 등)는 회원 ID·이메일·전화번호·순번이 아니라 유추할 수 없는 무작위 값으로 만들고, 회원과의 매핑은 내부에만 둔다.
- 빌링키는 카드 번호에 준하는 비밀로 다룬다. 저장 시 암호화하고, 조회 권한을 청구 서비스로 제한하며, 로그·응답·관리자 화면에 원문을 남기지 않는다.
- 회차 청구는 가맹점 스케줄러가 수행한다. 구독·회차별로 청구 시도를 원장에 기록하고, 같은 회차를 다시 청구하지 않도록 회차 업무키(구독 ID + 회차 번호)를 UNIQUE로 둔다.
- 자동결제 승인 응답이 늦을 수 있으므로 PG가 안내한 처리 시간보다 짧은 타임아웃을 두지 않는다. 타임아웃은 실패가 아니라 미확정으로 기록하고 같은 회차 키로 조회·대사한다.
- 금액 변경은 다음 회차 승인 요청 금액으로 반영하되, 증액은 구독 규칙의 사전 동의 기록이 있을 때만 적용한다.
- 해지·탈퇴·결제수단 변경 시 다음 회차 청구 예약을 먼저 끊고, 더 쓰지 않는 빌링키는 PG 삭제 API로 지운 뒤 삭제 결과를 기록한다.
- 청구 실패 코드를 재시도 가능(일시 오류)과 불가(카드 정지·한도 초과·키 만료 등)로 나누고, 불가 코드는 재시도하지 않고 고객에게 결제수단 갱신을 요청한다.

## 피해야 할 패턴

- 회원 ID나 이메일을 customerKey로 그대로 써서 남이 빌링키 연결을 추측할 수 있게 한다.
- 빌링키를 평문으로 저장하거나 디버그 로그에 남긴다.
- 해지한 구독의 빌링키를 삭제하지 않고 남겨 두어 실수로 다시 청구한다.
- 승인 타임아웃을 실패로 보고 같은 회차를 새 요청으로 다시 청구해 이중 결제가 난다.
- 청구 불가 코드에도 같은 카드로 매일 재시도한다.

## 검토 체크리스트

- [ ] PG에 넘기는 고객 식별자가 유추할 수 없는 무작위 값인가?
- [ ] 빌링키가 암호화 저장되고 로그·응답에 노출되지 않는가?
- [ ] 회차 청구가 구독 ID와 회차 번호로 한 번만 실행되는가?
- [ ] 승인 타임아웃을 미확정으로 기록하고 같은 회차 키로 대사하는가?
- [ ] 해지 시 청구 예약을 끊고 빌링키를 삭제하는가?
- [ ] 청구 실패 코드를 재시도 가능·불가로 나누는가?

## 관련 규칙

- [commerce-subscription-recurring-order](../commerce/commerce-subscription-recurring-order.md)
- [payment-idempotency](../payment/payment-idempotency.md)
- [network-cancellation](../payment/network-cancellation.md)
- [payment-kakaopay-online](../payment/payment-kakaopay-online.md)

## 출처

### 토스페이먼츠 — 코어 API 자동결제(빌링)

- source: https://docs.tosspayments.com/reference
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: Billing 객체(빌링키가 카드 정보 대신 쓰이고 customerKey와 연결), customerKey를 UUID 같은 무작위 값으로 만들라는 경고, 자동결제 승인은 최대 60초가 걸리니 타임아웃을 60초 이상으로 두라는 안내, 빌링키 삭제 API를 확인했다. 한 PG의 계약이며 다른 PG의 규격을 입증하지 않는다.

### 토스페이먼츠 — 자동결제(빌링) 가이드

- source: https://docs.tosspayments.com/guides/v2/billing
- type: official-documentation
- sourceVersion: v2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 구독 서비스는 가맹점이 API로 직접 구축하고, 해지는 다음 결제일에 승인 API를 호출하지 않으며, 쓰지 않는 빌링키는 삭제 API로 지울 수 있다는 설명을 확인했다. 자동결제는 추가 계약이 필요하다.

## 태그

- billing
- billing-key
- subscription
- recurring-payment
- security

## 검색 표현

- 빌링키
- 자동결제
- 정기결제
- 구독 결제
- customerKey
- 빌링키 삭제
