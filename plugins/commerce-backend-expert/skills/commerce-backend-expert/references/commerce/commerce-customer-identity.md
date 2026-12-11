# 고객과 식별자: 회원, 비회원, 수신자를 분리한다

- id: commerce-customer-identity
- domain: commerce
- category: customer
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

로그인 계정, 주문자, 수령자, 결제자, 배송지는 같은 사람이 아닐 수 있으므로 식별자를 분리한다.

## 적용 조건

- 회원·비회원 주문자, 수령자, 배송지를 저장하거나 개인정보 변경·탈퇴를 처리한다.

## 적용하지 않는 조건

- 개인정보의 암호화·마스킹·접근 통제는 `commerce-security-privacy`, API 권한과 소유권 검증은 `spring-security-authz`가 다룬다.

## 전제

- 주문 시점의 주문자·수령자·배송지를 스냅샷으로 따로 저장할 수 있다.
- 법적 보존 대상과 마스킹 대상의 구분은 사업자가 정한다.

## 업무 맥락

이커머스에서는 회원 주문, 비회원 주문, 선물하기, 대리 구매, 법인 구매가 모두 발생한다.
주문자는 주문을 제출한 주체, 결제자는 결제를 수행한 주체, 수령자는 상품을 받는 주체다. 법인 구매·대리 결제에서는 서로 다를 수 있으며 계정 소유자와도 구별한다.
개인정보 삭제 요청과 과거 주문 보존 의무가 충돌할 수 있으므로 식별자와 스냅샷 정책이 필요하다.

## 반드시 지켜야 할 원칙

- customerId, orderer snapshot, recipient snapshot, delivery address snapshot을 분리한다.
- 비회원 주문도 추적 가능한 주문 식별자와 인증 수단을 가진다.
- 개인정보 변경이나 탈퇴가 과거 주문의 회계, 정산, 배송 이력을 깨지 않는다.

## 권장 흐름

- 계정 식별자와 주문 시점 주문자 정보를 분리해 저장한다.
- 배송지와 수령자 연락처는 주문 시점 스냅샷으로 보존한다.
- 개인정보 삭제 요청 시 법적 보존 대상과 마스킹 대상을 구분한다.

## 기술 구현 참고

- 회원 테이블을 주문 이력의 유일한 개인정보 원천으로 사용하지 않는다.
- 주문에는 필요한 최소 개인정보 스냅샷만 저장하고 민감 값은 암호화 또는 마스킹한다.
- 탈퇴 회원은 계정 상태와 주문 참조 무결성을 분리해 처리한다.

## 실패 시나리오

- 회원 이름 변경 후 과거 주문의 주문자명이 함께 바뀐다.
- 회원 탈퇴 시 주문, 환불, 정산 이력이 조회 불가능해진다.
- 선물 주문에서 주문자와 수령자를 혼동해 개인정보가 잘못 노출된다.

## 검토 체크리스트

- [ ] 회원, 주문자, 수령자, 결제자가 분리되어 있는가?
- [ ] 비회원 주문 조회와 인증 경로가 있는가?
- [ ] 개인정보 보존, 마스킹, 삭제 정책이 주문 이력과 충돌하지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 개인정보 보호법 제3조·제16조·제21조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=283839&efYd=20260911
- type: official-documentation
- sourceVersion: 법률 제21445호; 시행 2026-09-11
- publishedAt: 2026-03-10
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 처리 목적에 필요한 최소한의 개인정보만 수집하고 목적 외로 활용하지 않으며(제3조제1항·제2항, 제16조제1항), 보유기간이 지나거나 목적을 달성하면 지체 없이 파기하되 다른 법령으로 보존할 때는 분리해 저장한다(제21조제1항·제3항)는 원문을 확인했다. 계정·주문자·수령자·결제자 정보를 목적별로 나눠 저장하는 근거로 쓴다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제6조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 거래기록과 거래 주체 식별 정보는 소비자가 개인정보 이용 동의를 철회해도 대통령령에 따라 보존할 수 있다(제1항·제2항)는 원문을 확인했다. 회원 탈퇴 뒤에도 주문 당시 주문자·수령자 정보를 거래기록으로 분리 보존하는 근거다. 보존 기간은 시행령 제6조를 따른다.

## 태그

- customer
- identity
- guest-order
- privacy
- snapshot
- pii

## 검색 표현

- 비회원 주문
- 주문자와 수령자
- 회원 식별자
- 회원 탈퇴 주문
- guest checkout
