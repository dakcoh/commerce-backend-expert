# 프로모션 규칙 엔진 설계

- id: promotion-rules
- domain: coupon
- category: promotion
- severity: medium
- status: active
- reviewLevel: unreviewed
- evidenceLevel: project-guidance
- owner: commerce-context-maintainers
- verifiedBy: not-recorded
- lastReviewedAt: not-recorded
- changeNote: not-recorded
- jurisdiction: KR

## 요약

프로모션은 우선순위·조합·버전을 명시하고, 규칙 규모와 운영 변경 요구에 따라 단순 코드·Strategy/Specification·DB 기반 규칙 엔진을 선택한다

## 적용 조건

- 여러 프로모션의 우선순위·중복 적용·정책 버전을 정해야 하는 할인 규칙 구조를 설계한다.

## 적용하지 않는 조건

- 개별 쿠폰의 유효성 검증은 `coupon-validation`, 쿠폰 할인 금액 계산의 세부는 `coupon-discount-calculation`이 다룬다.
- 주문 라인별 할인 배부는 `commerce-promotion-allocation`이 다룬다.

## 전제

- 프로모션 규칙의 규모와 운영 변경 요구(변경 빈도·운영자 편집·감사)를 파악할 수 있다.

## 구현 가이드

- 작고 고정된 규칙은 명확한 조건문과 테스트로 관리할 수 있다. 조합 규모·변경 빈도·운영자 편집·감사 요구가 커지면 Strategy/Specification 또는 규칙 엔진을 비교한다
- DB 기반 규칙은 지원하는 조건·할인 유형·우선순위·기간을 검증하고 정책 버전·활성화·롤백을 관리한다. 새로운 조건의 표현력을 추가할 때는 코드 변경이 필요할 수 있다
- 우선순위 기반 적용: 우선순위 높은 프로모션 먼저 적용, 중복 적용 여부는 플래그로 제어
- 프로모션 중복 적용 허용 시 최대 할인 한도 반드시 설정
- 우선순위가 같은 프로모션의 처리 순서(동률 기준)를 정해 같은 주문의 결과가 실행마다 달라지지 않게 한다
- 주문에는 적용한 프로모션과 정책 버전을 저장해 환불·정산에서 같은 결과를 재현한다

## 피해야 할 패턴

- 규칙 규모와 운영 요구를 확인하지 않고 조건문 또는 규칙 엔진 중 하나를 무조건 강제
- 프로모션 중복 적용 시 최대 할인 한도 미설정 — 할인 금액 통제 불가

## 검토 체크리스트

- [ ] 프로모션 중복 적용 시 최대 할인 한도가 설정됐는가?
- [ ] 프로모션 우선순위·동률 기준·중복 적용 여부가 정의되어 있는가?
- [ ] 주문에 적용한 프로모션과 정책 버전을 저장하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/coupon.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

## 태그

- promotion
- rule-engine
- strategy
- specification
- priority
