# 상품 카탈로그: Product, SKU, Offer를 분리한다

- id: commerce-catalog-model
- domain: commerce
- category: catalog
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

고객이 보는 상품, 실제 판매 단위, 채널별 판매 조건을 하나의 테이블로 합치지 않는다.

## 적용 조건

- 상품·옵션·판매자·채널별 판매 조건을 저장하는 모델을 설계한다.

## 적용하지 않는 조건

- 채널별 상품 코드 매핑과 동기화는 `commerce-channel-seller-distribution`, 검색 노출용 조회 모델은 `commerce-search-discovery`가 다룬다.
- 재고 수량의 정의는 `commerce-inventory-availability`가 다룬다.

## 전제

- 재고 관리 단위(SKU)와 고객 노출 단위(Product)를 구분한다.
- 주문 시점의 상품명·옵션명·판매자·가격을 주문 라인에 스냅샷으로 저장할 수 있다.

## 업무 맥락

이커머스 유통에서는 같은 상품도 옵션, 판매자, 채널, 판매 기간에 따라 재고와 가격이 달라진다.
Product는 고객이 탐색하는 상품 설명, SKU는 재고를 관리하는 최소 단위,
Offer는 특정 판매자가 특정 채널에서 제시하는 가격과 판매 조건이다.

## 반드시 지켜야 할 원칙

- 재고는 Product가 아니라 SKU 단위로 관리한다.
- 주문 라인에는 주문 당시의 상품명, 옵션명, 판매자, 가격을 스냅샷으로 보존한다.
- 판매 중단과 상품 데이터 삭제를 구분한다. 과거 주문의 참조 무결성을 깨지 않는다.

## 권장 흐름

- Product에 노출용 이름, 설명, 카테고리, 미디어를 연결한다.
- SKU에 옵션 조합, 바코드, 재고 관리 코드를 연결한다.
- Offer에 판매자, 채널, 판매가, 판매 기간, 판매 상태를 연결한다.

## 기술 구현 참고

- product_id, sku_id, offer_id를 분리하고 주문에는 세 식별자와 스냅샷을 함께 저장한다.
- SKU 옵션 조합에는 중복 방지 UNIQUE 제약을 둔다.
- 검색 인덱스는 조회 모델로 취급하고 DB 원장과 분리한다.

## 실패 시나리오

- 상품명 변경 후 과거 주문 상세의 상품명이 함께 바뀐다.
- 색상 옵션 하나의 품절이 전체 상품 품절로 처리된다.
- 판매자별 가격 차이를 표현하지 못해 채널 확장이 막힌다.

## 검토 체크리스트

- [ ] Product, SKU, Offer의 책임이 분리됐는가?
- [ ] 주문 라인에 상품 정보 스냅샷이 남는가?
- [ ] 판매 중단 상품도 과거 주문에서 조회 가능한가?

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
- note: 계약체결 전 재화등의 명칭·종류·내용과 재화 정보, 가격과 지급방법을 표시·고지하고 계약내용 서면을 교부해야 한다(제2항제2호·제2호의2·제3호)는 원문을 확인했다. 주문 라인에 주문 당시 상품명·옵션·판매자·가격을 스냅샷으로 남기는 근거로 쓴다. 품목별 상품정보제공 고시(제4항)의 세부 항목은 확인하지 않았다.

### 전자상거래 등에서의 소비자보호에 관한 법률 시행령 제6조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=292285&efYd=20261201
- type: official-documentation
- sourceVersion: 대통령령 제36900호; 시행 2026-12-01
- publishedAt: 2026-12-01
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 계약·청약철회 기록과 대금결제·재화 공급 기록은 5년, 표시·광고 기록은 6개월 보존한다(제1항)는 원문을 확인했다. 판매 중단과 상품 데이터 삭제를 구분해 과거 주문의 참조를 유지해야 하는 근거다.

## 태그

- catalog
- product
- sku
- offer
- snapshot
- distribution

## 검색 표현

- 상품 옵션
- SKU 설계
- 상품 테이블 설계
- 판매 조건
- product SKU
