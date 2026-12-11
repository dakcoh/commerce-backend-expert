# 멤버십 등급: 산정 기준과 혜택 적용 시점을 고정한다

- id: commerce-membership-tier-benefits
- domain: commerce
- category: membership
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

회원 등급은 주문 시점의 혜택 스냅샷과 등급 산정 이력을 분리해 계산한다.

## 적용 조건

- 회원 등급을 산정하고 주문 시점에 등급 혜택을 적용한다.

## 적용하지 않는 조건

- 쿠폰·프로모션 할인 계산은 `coupon-discount-calculation`·`promotion-rules`, 포인트 적립·사용은 `commerce-loyalty-point-ledger`가 다룬다.

## 전제

- 산정 기준 기간·제외 주문·반품 반영 기준이 정책으로 정해져 있다.
- 주문에 적용한 등급과 혜택 정책 버전을 스냅샷으로 저장할 수 있다.

## 업무 맥락

멤버십은 할인, 적립률, 무료배송, 쿠폰 발급에 영향을 준다.
등급 산정 기간과 혜택 적용 시점이 불명확하면 고객별 혜택 차이를 설명하기 어렵고 환불 시 금액이 어긋난다.

## 반드시 지켜야 할 원칙

- 등급 산정 기준 기간, 제외 주문, 반품 반영 기준을 명시한다.
- 주문에는 주문 당시 적용된 등급과 혜택 정책 버전을 스냅샷으로 저장한다.
- 등급 변경은 이력으로 남기고 소급 적용 여부를 정책으로 고정한다.

## 권장 흐름

- 월별 또는 분기별 등급 산정 대상 주문을 수집한다.
- 취소, 반품, 비정상 주문을 제외하고 실적을 계산한다.
- 등급 변경 예정 이력을 만들고 적용일에 활성화한다.
- 주문 생성 시 현재 등급 혜택을 가격 계산에 반영하고 스냅샷을 저장한다.

## 기술 구현 참고

- membership_tier_history와 benefit_policy_version을 분리한다.
- 등급 배치는 재실행 가능하도록 산정 기간 + userId에 UNIQUE 제약을 둔다.
- 혜택 계산은 쿠폰/프로모션 엔진과 충돌하지 않도록 우선순위를 명시한다.

## 실패 시나리오

- 반품 주문을 실적에 포함해 등급이 과다 상승한다.
- 등급 정책 변경 후 과거 주문 환불 금액이 재계산되어 달라진다.
- 등급 산정 배치 재실행으로 등급 변경 알림과 쿠폰이 중복 발급된다.

## 검토 체크리스트

- [ ] 등급 산정 기간과 제외 조건이 명시되어 있는가?
- [ ] 주문 시점 등급과 혜택 정책 버전을 저장하는가?
- [ ] 등급 배치가 멱등하고 변경 이력을 남기는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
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
- note: 가격(결정 방법 포함)과 지급방법 등 거래조건을 계약 전에 표시·고지하고(제2항제3호), 표시·고지한 거래조건을 성실하게 이행해야 한다(제5항)는 원문을 확인했다. 주문 당시 적용한 등급과 혜택 정책 버전을 스냅샷으로 남겨 이후 등급 변경이 과거 주문 조건을 바꾸지 않게 하는 근거로 쓴다. 등급 산정 기준 자체를 정하는 법령은 확인하지 않았다.

## 태그

- membership
- tier
- benefit
- policy-version
- batch
- snapshot

## 검색 표현

- 회원 등급
- 등급 혜택
- 등급 산정
- 멤버십 할인
- membership tier
