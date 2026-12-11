# 쿠폰 할인 금액 계산 — 복잡도 높은 케이스

- id: coupon-discount-calculation
- domain: coupon
- category: calculation
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 정률 상한, 적용 순서, 포인트 병행, 배부 스냅샷, 음수 방지를 부가가치세법 제29조·시행령 제61조, 전자상거래법 제13조 원문 범위와 대조했다. 수정 사항은 없다. 개별 포인트 제도의 세무 분류는 미검증이다.
- jurisdiction: KR

## 요약

정률 할인의 cap 처리, 복수 쿠폰 적용 순서, 부분 취소 역산까지 정책을 명확히 정의해야 한다

## 적용 조건

- 정률·정액 쿠폰, 포인트 또는 부분 취소가 주문 할인과 환불 계산에 영향을 준다.

## 적용하지 않는 조건

- 쿠폰 발급 수량 제어는 `coupon-issuance`, 사용 가능 여부 검증은 `coupon-validation`이 다룬다.
- 프로모션 규칙의 우선순위·조합 구조는 `promotion-rules`, 주문 라인별 할인 배부는 `commerce-promotion-allocation`이 다룬다.

## 전제

- 할인 순서·배부·반올림·혜택 회수 조건은 주문 시점의 정책 버전과 스냅샷을 따른다.

## 구현 가이드

- 정률 할인 cap(최대 할인 금액) 처리: 예) 20% 할인, 최대 5,000원 → 50,000원 주문 시 할인액 = min(10,000, 5,000) = 5,000원
- 복수 쿠폰 적용 순서: 정률→정액 또는 정액→정률 등 정책에 따라 최종 할인액이 달라진다. 적용 순서와 정책 버전을 주문 스냅샷에 저장한다
- 플랫폼 정책으로 쿠폰 중복 적용 가능 여부 정의 필요
- 쿠폰 + 포인트 병행 사용: 쿠폰 할인 후 잔액에 포인트 적용인지 원금에 적용인지 정책 확인 필수
- 주문 시점에 주문 라인별 할인·부담 주체·반올림 잔차를 배부하고 스냅샷을 저장한다. 배부 합계는 실제 적용한 총 할인액과 일치해야 한다
- 부분 취소는 저장된 배부 결과와 정책으로 역산한다. 최소 주문금액 미달 시 혜택 유지·회수·부분 회수 여부를 정책에 따라 결정하며, 모든 쿠폰에 단순 비례 배부나 자동 회수를 요구하지 않는다
- 할인액은 할인 대상 금액을 넘지 않게 상한을 두어 라인·주문 결제액이 음수가 되지 않게 한다. 정률 할인의 원 단위 처리(절사·반올림)도 정책으로 고정하고 화면과 서버가 같은 규칙을 쓴다

## 피해야 할 패턴

- 정률 할인 cap 처리 누락 — 최대 할인 금액 초과 발생
- 복수 쿠폰 적용 순서 미정의 — 최종 할인액이 정책과 달라짐
- 현재 정책으로 과거 주문을 다시 계산하거나, 혜택 유지 정책인데 최소금액 미달만으로 할인액을 회수
- 할인 후 결제액이 음수가 되거나, 원 단위 처리 방식이 화면 계산과 서버 계산에서 다름

## 검토 체크리스트

- [ ] 정률 할인의 최대 할인 금액 캡(cap)이 처리됐는가?
- [ ] 복수 쿠폰 적용 순서와 정책 버전을 주문 시점에 저장하는가?
- [ ] 부분 취소 시 배부 스냅샷과 혜택 유지·회수 정책으로 할인액을 재현하는가?
- [ ] 할인액이 할인 대상 금액을 넘지 않고 원 단위 처리 규칙이 고정됐는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/coupon.yml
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
- note: 통상의 대가에서 직접 깎아 주는 금액은 공급가액에 포함하지 않는다(제5항제1호)는 원문과, 마일리지 등으로 대금을 결제하는 거래의 공급가액은 대통령령으로 정한다(제3항제6호)는 위임을 확인했다. 할인 적용 순서와 원 단위 처리가 공급가액에 반영되므로 주문 시점 스냅샷을 남기는 근거로 쓴다.

### 부가가치세법 시행령 제61조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=283641&efYd=20260227
- type: official-documentation
- sourceVersion: 대통령령 제36133호; 시행 2026-02-27
- publishedAt: 2026-02-27
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 마일리지·포인트로 대금 일부를 결제받으면 자기적립마일리지등은 공급가액에서 빠지고, 그 외 마일리지등은 보전받은 금액 등 조건에 따라 달리 계산한다(제2항제9호·제10호)는 원문을 확인했다. 쿠폰과 포인트를 함께 쓸 때 결제 수단별 금액을 구분해 저장해야 하는 근거다. 개별 포인트 제도의 세무 분류는 확인하지 않았다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제13조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 가격과 지급방법을 계약 전에 표시·고지하고(제2항제3호), 표시·고지한 거래조건을 성실하게 이행해야 한다(제5항)는 원문을 확인했다. 화면과 서버의 할인 계산·원 단위 처리가 같아야 하는 근거로 쓴다.

## 태그

- coupon
- discount
- calculation
- partial-cancel
- point

## 검색 표현

- 쿠폰 할인 계산
- 정률 할인 상한
- 중복 쿠폰
- 쿠폰 포인트 함께
- coupon discount cap
