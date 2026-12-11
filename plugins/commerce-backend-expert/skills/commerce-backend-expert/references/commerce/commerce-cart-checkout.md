# 장바구니와 체크아웃: 임시 견적과 확정 주문을 분리한다

- id: commerce-cart-checkout
- domain: commerce
- category: checkout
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

장바구니 금액은 임시 견적이며 주문 생성 시 가격, 재고, 쿠폰, 배송비를 반드시 재검증한다.

## 적용 조건

- 고객이 담은 상품의 금액을 보여 주고, 주문을 만들기 전에 가격·재고·쿠폰·배송비를 다시 확인한다.

## 적용하지 않는 조건

- 주문 생성 이후의 상태 전이는 `commerce-order-lifecycle`, 결제 승인 처리는 `commerce-payment-ledger`·`payment-status-machine`이 다룬다.
- 쿠폰 유효성 검증의 세부는 `coupon-validation`이 다룬다.

## 전제

- 체크아웃 견적에 만료 시각과 정책 버전을 저장할 수 있다.
- 주문 생성 시 선택한 재고 모델에 따라 수량을 원자적으로 확보할 수 있다.

## 업무 맥락

장바구니는 오래 유지될 수 있고 그 사이 가격, 재고, 쿠폰 조건, 배송 가능 여부가 바뀐다.
고객에게 보인 금액과 실제 결제 금액이 달라질 수 있으므로 체크아웃 단계에서 확정 계산이 필요하다.

## 반드시 지켜야 할 원칙

- 장바구니 항목은 주문 라인이 아니며 회계 원장이 아니다.
- 주문 생성 직전 가격, 재고, 쿠폰, 배송비, 구매 제한을 다시 검증한다.
- 체크아웃 견적에는 만료 시각과 정책 버전을 포함한다.
- 가격·할인액·배송비는 클라이언트가 보낸 값을 쓰지 않고 서버가 원장 기준으로 다시 계산한다.

## 권장 흐름

- 장바구니에 상품과 수량을 담는다.
- 체크아웃 진입 시 견적을 계산하고 고객에게 보여준다.
- 주문 생성 시 견적을 재검증하고 선택한 재고 모델에 따라 원자적으로 수량을 확보한 뒤 결제 대기를 시작한다.
- 견적과 실제 주문 금액이 다르면 고객 확인 또는 재계산 응답을 반환한다.

## 기술 구현 참고

- cart_item과 order_line을 분리하고 cart는 soft state로 취급한다.
- checkout_quote에는 quoteId, expiresAt, priceVersion, promotionVersion을 둔다.
- 주문 생성 API는 quoteId처럼 체크아웃 시도에 묶인 멱등성 키로 중복 주문 생성을 막는다. 같은 키로 결제수단·배송지·수량이 다른 요청이 오면 기존 주문을 돌려주지 않고 거부한다.

## 실패 시나리오

- 장바구니 가격을 그대로 주문에 복사해 만료 쿠폰이 적용된다.
- 재고 품절 후에도 오래된 장바구니로 결제가 진행된다.
- 사용자 재시도로 같은 체크아웃이 두 주문으로 생성된다.

## 검토 체크리스트

- [ ] 장바구니와 주문 라인이 분리되어 있는가?
- [ ] 주문 생성 직전에 가격, 재고, 쿠폰, 배송비를 재검증하는가?
- [ ] 체크아웃 견적 만료와 중복 주문 방어가 있는가?
- [ ] 클라이언트가 보낸 금액을 쓰지 않고 서버에서 다시 계산하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제7조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 거래 대금이 부과되는 시점이나 청약 전에 소비자가 내용을 확인하거나 바로잡을 수 있는 절차를 마련해야 한다는 원문을 확인했다. 장바구니 견적을 주문 생성 시 재검증하고 바뀐 금액을 결제 전에 다시 보여 주는 근거로 쓴다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제14조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 청약을 받으면 수신 확인과 판매 가능 여부를 신속히 알리고(제1항), 계약체결 전에 청약내용을 확인·정정·취소할 수 있는 절차를 갖춰야 한다(제2항)는 원문을 확인했다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제21조의2

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 가격 표시·광고의 첫 화면에서 필수로 지급해야 하는 총금액 중 일부만 표시하는 행위를 금지한다(제1항제1호)는 원문을 확인했다. 배송비 등 필수 비용을 포함한 총액을 서버가 다시 계산해 일관되게 표시해야 하는 근거다. 같은 조의 세부 지침(제2항)은 확인하지 않았다.

## 태그

- cart
- checkout
- quote
- price-validation
- reservation
- idempotency

## 검색 표현

- 장바구니
- 체크아웃
- 주문서 금액 재검증
- 가격 변경 주문
- checkout validation
