# 주문 생명주기: 상태 전이와 이력을 명시한다

- id: commerce-order-lifecycle
- domain: commerce
- category: order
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

주문 상태를 임의로 덮어쓰지 말고 허용된 전이, 전이 사유, 행위자를 기록한다.

## 적용 조건

- 주문과 주문 라인의 상태를 전이시키고 전이 이력(사유·행위자·시각)을 남긴다.

## 적용하지 않는 조건

- 결제 시도와 환불 거래의 상태 전이는 `payment-status-machine`, 결제 거래 원장은 `commerce-payment-ledger`가 다룬다.
- 배송과 반품 물류의 상태 추적은 `commerce-fulfillment-reverse-logistics`가 다룬다.

## 전제

- 허용 상태 전이를 정의할 수 있다.
- 주문 전체 상태와 주문 라인 상태를 분리해 저장할 수 있다.

## 업무 맥락

주문은 생성, 결제, 상품 준비, 배송, 구매 확정, 취소, 반품으로 이어진다.
주문 전체와 주문 라인의 상태가 다를 수 있으며, 부분 취소와 부분 배송이 흔하다.

## 반드시 지켜야 할 원칙

- 허용된 상태 전이만 수행한다. PAID 주문을 CREATED로 되돌리지 않는다.
- 주문 전체 상태와 주문 라인 상태를 분리한다.
- 상태 변경 이력에 이전 상태, 이후 상태, 사유, 행위자, 발생 시각을 기록한다.

## 권장 흐름

- CREATED 상태에서 주문을 생성하고 결제 대기 시간을 제한한다.
- 결제 성공 후 PAID, 출고 준비 후 FULFILLING, 배송 완료 후 DELIVERED로 전이한다.
- 부분 취소와 반품은 주문 라인 단위로 처리하고 주문 전체 상태를 다시 계산한다.
- 사용자 취소 의사와 결제의 늦은 승인이 경합하면 원 결제 시도를 조회하고 조건부 상태 전이·멱등 보상으로 대사한다. 취소 요청만으로 승인 실패를 확정하거나 늦은 승인으로 취소 의사를 덮지 않는다.
- 결제 대기 시간이 지난 CREATED 주문은 만료 상태로 전이하고 확보한 재고·쿠폰을 한 번만 해제한다. 만료 뒤 늦게 도착한 결제 승인은 취소 또는 보상 대상으로 대사한다.
- DELIVERED 이후 구매 확정(고객 확정 또는 정책상 자동 확정)을 별도 전이로 기록한다. 정산·리뷰의 기준 이벤트로 쓸 수 있다.

## 기술 구현 참고

- 상태 전이 메서드를 엔티티 또는 도메인 서비스에 모으고 임의 setter 사용을 피한다.
- 동시 변경에는 version 컬럼 또는 조건부 UPDATE를 사용한다.
- order_status_history를 append-only 이력으로 유지한다.

## 실패 시나리오

- 결제 웹훅과 사용자 취소 요청이 동시에 도착해 잘못된 상태가 저장된다.
- 한 상품만 취소했는데 주문 전체가 취소된다.
- 운영자가 상태 변경 원인을 추적할 수 없다.

## 검토 체크리스트

- [ ] 주문과 주문 라인의 상태가 분리됐는가?
- [ ] 허용 상태 전이 표가 있는가?
- [ ] 상태 변경 이력과 동시성 제어가 있는가?
- [ ] 결제 대기 만료 시 재고·쿠폰 해제와 늦은 승인 대사가 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제6조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 표시·광고, 계약내용과 그 이행 등 거래기록을 보존하고 소비자가 열람할 수 있게 해야 한다(제1항)는 원문을 확인했다. 주문 상태를 덮어쓰지 않고 전이 사유·행위자를 이력으로 남기는 근거로 쓴다.

### 전자상거래 등에서의 소비자보호에 관한 법률 시행령 제6조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292285&efYd=20261201
- type: official-documentation
- sourceVersion: 대통령령 제36900호; 시행 2026-12-01
- publishedAt: 2026-12-01
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 계약·청약철회 기록과 대금결제·재화 공급 기록 5년, 소비자 불만·분쟁처리 기록 3년 등 보존 기간(제1항)을 확인했다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제14조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 청약을 받으면 수신 확인과 판매 가능 여부를 신속히 알려야 한다(제1항)는 원문을 확인했다. 주문 접수와 판매 확정 상태를 구분하는 근거다.

## 태그

- order
- lifecycle
- state-machine
- history
- partial-cancel

## 검색 표현

- 주문 상태
- 주문 상태 전이
- 주문 이력
- 부분 취소
- order status
