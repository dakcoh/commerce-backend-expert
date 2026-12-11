# 쿠폰 유효성 검증 핵심 항목

- id: coupon-validation
- domain: coupon
- category: validation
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

쿠폰 적용 전 유효 기간·사용 조건·중복 사용·발급 대상을 서버 측에서 모두 검증해야 한다

## 적용 조건

- 쿠폰을 주문에 적용하기 전에 유효 기간·사용 대상·중복 사용·사용 한도를 서버에서 검증한다.

## 적용하지 않는 조건

- 선착순 발급의 수량 경합은 `coupon-issuance`, 할인 금액 계산은 `coupon-discount-calculation`이 다룬다.

## 전제

- 쿠폰 상태(예: ISSUED → USED)와 사용 대상 조건(카테고리·상품·최소 주문금액)이 서버에 저장되어 있다.
- 유효 기간 판정에 서버 시간을 쓸 수 있다.

## 구현 가이드

- 유효 기간: 쿠폰 정책의 기간(고정 기간 또는 발급일 기준 상대 기간)으로 만료를 판단한다. 서버 시간 기준이며 클라이언트 시간을 믿지 않는다. 기간 경계의 시간대(예: KST)와 끝 시각 포함 여부를 명시한다
- 사용 대상 조건: 특정 카테고리/상품/최소 주문금액 제한 여부 확인
- 중복 사용 여부: 이미 사용된 쿠폰인지 확인 (쿠폰 상태: ISSUED → USED). 주문 대기 중 쿠폰을 RESERVED로 잡는 모델이면 RESERVED도 사용 중으로 본다
- 1인 사용 한도: 동일 쿠폰 코드를 동일 유저가 여러 번 사용하는 시나리오 방어
- 발급 대상 검증: 특정 유저에게만 발급된 쿠폰을 타인이 사용하는 시나리오 방어
- 쿠폰 상태 업데이트 시 낙관락 또는 CAS(Compare-And-Swap) 처리 — 동시 요청으로 중복 사용 방지
- 적용 시점 검증과 별개로 주문 생성 시점에 다시 검증한다. 장바구니에서 통과한 쿠폰도 주문 전에 만료되거나 조건이 바뀔 수 있다

## 피해야 할 패턴

- 클라이언트 만료 시간 신뢰 — 서버 시간 기준으로 반드시 재검증
- 동시성 제어 없이 쿠폰 상태 업데이트 — 동시에 같은 쿠폰 적용 요청 시 중복 사용 가능

## 검토 체크리스트

- [ ] 쿠폰 유효 기간을 서버 시간 기준으로 검증하는가?
- [ ] 쿠폰 적용 대상 조건(카테고리/상품/최소금액)을 검증하는가?
- [ ] 쿠폰 중복 사용 방지 (상태 USED 확인)가 있는가?
- [ ] 쿠폰 상태 업데이트 시 동시성 제어(낙관락/CAS)가 있는가?
- [ ] 다른 사용자에게 발급된 쿠폰의 사용을 거부하는가?
- [ ] 주문 생성 시점에 쿠폰을 다시 검증하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/coupon.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제13조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 가격과 지급방법 등 거래조건을 계약 전에 표시·고지하고(제2항제3호), 표시·고지한 거래조건을 성실하게 이행해야 한다(제5항)는 원문을 확인했다. 쿠폰의 유효 기간·대상·최소 금액 조건을 안내한 대로 서버에서 일관되게 판정하는 근거로 쓴다. 서버 측 검증을 요구하는 보안 기준은 이 출처가 다루지 않는다.

## 태그

- coupon
- validation
- expiry
- duplicate-use
- concurrency

## 검색 표현

- 쿠폰 유효성
- 쿠폰 사용 조건
- 쿠폰 중복 사용
- coupon validation
