# 쿠폰과 프로모션: 혜택 계산, 배부, 사용 이력을 분리한다

- id: commerce-promotion-allocation
- domain: commerce
- category: promotion
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 라인별 배부·부담 주체·정책 버전 스냅샷을 부가가치세법 제29조와 대규모유통업법 제11조 원문 범위와 대조했다. 수정 사항은 없다. 플랫폼 부담 쿠폰의 에누리 해당 여부와 오픈마켓 거래의 대규모유통업법 적용은 미검증이다.
- jurisdiction: KR

## 요약

할인 규칙 적용과 실제 주문 라인별 할인 배부 결과를 분리해 환불과 정산을 재현 가능하게 만든다.

## 적용 조건

- 적용된 할인을 주문 라인별로 배부하고 부담 주체를 저장해 환불과 정산에서 재현한다.

## 적용하지 않는 조건

- 프로모션 규칙의 우선순위·조합 구조는 `promotion-rules`, 쿠폰 할인 금액의 계산 순서는 `coupon-discount-calculation`이 다룬다.
- 쿠폰 재발급과 포인트 복원의 허용 여부는 이 규칙이 정하지 않는 사업 정책이다.

## 전제

- 배부 정책과 반올림·잔여 오차 귀속 방식을 정할 수 있다.
- 혜택 부담 주체(플랫폼 또는 판매자)를 저장할 수 있다.

## 업무 맥락

쿠폰과 프로모션은 고객 경험뿐 아니라 환불 금액과 판매자 정산에 영향을 준다.
플랫폼 부담, 판매자 부담, 브랜드 부담을 구분하지 않으면 정산 시점에 비용 귀속을 알 수 없다.

## 반드시 지켜야 할 원칙

- 배부 대상은 `coupon-validation`·`promotion-rules`의 검증(유효 기간, 대상 상품, 최소 주문 금액, 사용자 한도, 중복 적용 가능 여부)을 통과한 혜택이다. 검증 로직을 배부 단계에서 따로 만들지 않는다.
- 적용된 혜택은 주문 라인별로 배부하고 부담 주체를 저장한다.
- 쿠폰 사용 상태 변경은 동시 요청에 안전해야 한다.

## 권장 흐름

- 적용 가능한 규칙을 조회하고 우선순위를 평가한다.
- 할인 캡과 중복 적용 정책을 반영해 혜택을 계산한다.
- 주문 라인별 할인액과 부담 주체별 금액을 배부한다.
- 부분 취소 시 주문 당시 정책 버전과 할인 배부 스냅샷을 기준으로 혜택 유지·회수·일부 회수와 환불액을 결정한다.

## 기술 구현 참고

- promotion_rule과 applied_benefit을 분리하고 정책 버전을 저장한다.
- 주문 대기 중 쿠폰을 잡아 두는 모델이면 ISSUED, RESERVED, USED, EXPIRED를 구분하고 예약 해제는 RESERVED에서 ISSUED로 되돌리는 전이로 기록한다. RESERVED 쿠폰은 다른 주문에 쓸 수 없다.
- 선착순 발급은 DB 조건부 수량 차감과 발급 범위에 맞는 UNIQUE 제약을 같은 트랜잭션에서 처리할 수 있다. Redis 선점을 선택하면 Lua Script와 영속 발급 원장·보상 대사를 함께 설계한다.

## 실패 시나리오

- 부분 취소 후 최소 주문 금액 미달 시 주문 당시 유지·회수 정책과 다르게 혜택을 처리한다.
- 같은 쿠폰이 동시 요청으로 두 주문에 사용된다.
- 판매자 부담 할인액을 알 수 없어 정산이 틀어진다.

## 검토 체크리스트

- [ ] 할인 캡, 우선순위, 중복 적용 정책이 있는가?
- [ ] 주문 라인별 배부와 부담 주체가 저장되는가?
- [ ] 부분 취소 시 주문 당시 정책 버전과 배부 스냅샷에 따라 혜택 유지·회수와 환불액을 결정하는가?
- [ ] 라인별 배부 합계가 실제 적용한 총 할인액과 일치하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 부가가치세법 제29조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=276117&efYd=20260102
- type: official-documentation
- sourceVersion: 법률 제21065호; 시행 2026-01-02
- publishedAt: 2025-10-01
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 공급가액에서 공급조건에 따라 통상의 대가에서 직접 깎아 주는 금액(제5항제1호)과 환입된 재화의 가액(제5항제2호)은 제외하고, 공급받는 자에게 지급하는 장려금은 과세표준에서 공제하지 않는다(제6항)는 원문을 확인했다. 같은 할인도 누가 어떤 방식으로 부담했는지에 따라 세무 처리가 달라질 수 있어 라인별 배부와 부담 주체를 남기는 근거로 쓴다. 플랫폼 부담 쿠폰의 에누리 해당 여부는 개별 세무 판단이며 이 출처로 판정하지 않는다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제11조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 판매촉진행사 비용은 행사 전 서면 약정 없이 납품업자등에게 부담시킬 수 없고, 분담비율은 예상이익 비율에 따르되 납품업자등의 분담은 100분의 50을 넘을 수 없다(제1항~제4항)는 원문을 확인했다. 제2조의 대규모유통업자(직전 사업연도 소매업종 매출액 1천억원 이상 등)와 그 납품업자등 거래에만 적용되며, 오픈마켓 중개 거래에 적용되는지는 확인하지 않았다.

## 태그

- promotion
- coupon
- allocation
- sponsor
- partial-refund
- lua

## 검색 표현

- 할인 배부
- 할인 안분
- 쿠폰 부담 주체
- 부분 환불 할인
- discount allocation
