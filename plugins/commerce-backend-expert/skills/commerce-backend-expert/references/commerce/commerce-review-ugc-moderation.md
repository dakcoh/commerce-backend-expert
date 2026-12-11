# 리뷰와 UGC: 작성 권한, 노출 상태, 신고 처리를 분리한다

- id: commerce-review-ugc-moderation
- domain: commerce
- category: review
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

리뷰는 구매 검증, 수정 이력, 이미지 검수, 신고와 블라인드 상태를 함께 관리해야 한다.

## 적용 조건

- 상품 리뷰와 이미지의 작성 권한·노출 상태·신고·삭제를 처리한다.

## 적용하지 않는 조건

- 개인정보 최소 수집과 암호화는 `commerce-security-privacy`가 다룬다.
- 리뷰 보상용 포인트·쿠폰 지급 정책은 이 규칙이 정하지 않는 사업 정책이며 지급 원장은 `commerce-loyalty-point-ledger`가 다룬다.

## 전제

- 주문 라인의 구매 이력과 소유권으로 작성 권한을 검증할 수 있다.
- 작성 허용 시점의 기준 이벤트(예: 배송 완료·구매 확정)가 정책으로 정해져 있다.

## 업무 맥락

리뷰는 상품 탐색과 전환율에 직접 영향을 주지만 허위 리뷰, 개인정보 노출, 광고성 콘텐츠 위험이 있다.
작성 가능 주문과 노출 가능한 리뷰를 분리하지 않으면 운영자가 문제 콘텐츠를 통제하기 어렵다.

## 반드시 지켜야 할 원칙

- 리뷰 작성 권한은 주문 라인의 구매 이력·소유권과 정책으로 검증한다. 작성 허용 시점은 배송 완료 또는 구매 확정 등 선택한 사업 정책을 따른다.
- 리뷰 본문, 평점, 이미지, 노출 상태, 신고 상태를 분리한다.
- 수정과 삭제는 이력과 감사 로그를 남긴다.
- 국내 사이버몰에 사용후기를 게시하면 작성 권한자 범위, 게시 기간, 평점 기준과 효과, 삭제 기준과 이의제기 절차를 후기를 보는 첫 화면(공간이 부족하면 바로 연결된 화면)에 공개한다(전자상거래법 제21조의4, 시행령 제27조의3). 공개한 기준과 실제 처리 로직을 같은 정책 버전으로 관리한다.

## 권장 흐름

- 정책에서 정한 배송 완료·구매 확정 등 기준 이벤트 이후 작성 가능 기간을 연다.
- 리뷰 작성 시 주문 라인 소유권과 중복 작성을 검증한다.
- 금칙어, 이미지, 개인정보 노출을 검수하고 노출 상태를 결정한다.
- 신고 누적 또는 운영자 판단에 따라 블라인드, 복구, 삭제를 처리한다.
- 후기 삭제·블라인드 시 작성자에게 사유를 알리고 이의제기를 받아 재검토 결과를 이력으로 남긴다.

## 기술 구현 참고

- 주문 라인당 1회 작성 정책이라면 orderLineId + userId 등으로 중복을 방어한다. 삭제 후 재작성·복수 작성 허용 여부에 맞게 제약과 수정 이력을 설계한다.
- review_status를 PENDING, VISIBLE, BLINDED, DELETED로 구분한다.
- 평점 집계는 이벤트 기반 projection으로 관리하고 재집계 작업을 준비한다.

## 실패 시나리오

- 구매하지 않은 사용자가 리뷰를 작성해 평점 신뢰도가 떨어진다.
- 리뷰 삭제 후 상품 평점 집계가 갱신되지 않는다.
- 이미지에 개인정보가 포함됐는데 즉시 공개된다.

## 검토 체크리스트

- [ ] 구매 검증과 중복 작성 방어가 있는가?
- [ ] 리뷰 노출 상태와 신고 처리가 분리되어 있는가?
- [ ] 평점 집계 projection과 재집계 경로가 있는가?
- [ ] 작성 권한·게시 기간·평점 기준·삭제 기준과 이의제기 절차를 첫 화면에 공개하고 실제 로직과 일치시키는가?
- [ ] 삭제·블라인드에 대한 이의제기 접수와 재검토 이력이 있는가?

## 관련 규칙

- [commerce-order-lifecycle](../commerce/commerce-order-lifecycle.md)
- [spring-security-authz](../spring-commerce/spring-security-authz.md)

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제21조의4, 시행령 제27조의3

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21 / 대통령령 제36900호; 시행 2026-12-01
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 사용후기를 게시하는 사업자가 작성 권한자 범위, 게시 기간, 등급평가 기준과 효과, 삭제 기준과 이의제기 절차를 첫 화면(공간 제약 시 직접 연결 화면)에 공개해야 한다는 원문을 확인했다. 시행령 원문은 lsiSeq=292285이며 제27조의3은 2026-07-20 신설이다. 허위 후기 판단 기준은 확인하지 않았다.

## 태그

- review
- ugc
- moderation
- rating
- purchase-verification
- audit

## 검색 표현

- 상품 리뷰
- 리뷰 신고
- 구매 인증 리뷰
- 리뷰 노출
- UGC moderation
