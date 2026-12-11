# 유통 채널과 판매자: 원장과 채널별 노출 모델을 분리한다

- id: commerce-channel-seller-distribution
- domain: commerce
- category: distribution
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

자사몰, 오픈마켓, 판매자, 창고가 늘어날 것을 고려해 채널별 상품·가격·재고 동기화를 경계로 분리한다.

## 적용 조건

- 자사몰 외에 오픈마켓·판매자·창고 등 여러 채널의 상품·가격·재고를 동기화하거나 외부 주문을 수집한다.

## 적용하지 않는 조건

- 단일 채널 안에서 상품 구조를 정하는 것은 `commerce-catalog-model`, 재고 수량의 의미와 차감은 `commerce-inventory-availability`가 다룬다.

## 전제

- 내부 SKU를 원장 식별자로 두고 외부 채널 상품 코드를 매핑 테이블로 관리할 수 있다.
- 외부 주문을 외부 주문 번호와 채널 ID 조합으로 식별할 수 있다.

## 업무 맥락

이커머스 유통은 자사몰 하나에서 시작해도 외부 마켓, 입점 판매자, 여러 창고로 확장될 수 있다.
채널마다 상품 코드, 가격 정책, 재고 반영 지연, 주문 수집 방식이 다르다.

## 반드시 지켜야 할 원칙

- 내부 SKU를 원장 식별자로 두고 외부 채널 상품 코드는 매핑 테이블로 관리한다.
- 채널에 전송한 재고와 실제 원장 재고의 차이를 감시한다.
- 외부 주문 수집은 외부 주문 번호와 채널 ID 조합으로 멱등 처리한다.
- 채널 재고는 가능하면 증감값이 아니라 원장 기준 절대 수량으로 보낸다. 전송 순서가 바뀌어도 오래된 값이 최신 값을 덮지 않도록 버전이나 기준 시각을 비교한다.

## 권장 흐름

- 내부 상품과 채널 상품 코드를 매핑한다.
- 채널별 판매가와 노출 상태를 발행한다.
- 외부 주문을 수집하고 내부 주문으로 변환한다.
- 재고, 취소, 배송 상태를 채널로 다시 동기화한다.

## 기술 구현 참고

- channel_product_mapping과 channel_sync_history를 둔다.
- 외부 API 호출은 재시도, 지수 백오프, 실패 큐를 포함한다. 자동 재시도는 다시 보내도 결과가 같은 호출(절대 수량·가격 전송, 조회)에만 적용한다. 채널 계약이 멱등을 보장하지 않는 생성 요청은 결과를 조회한 뒤 다시 요청한다.
- 채널별 어댑터로 외부 스키마를 내부 모델과 격리한다.

## 실패 시나리오

- 외부 마켓 주문을 중복 수집해 배송이 두 번 진행된다.
- 채널 재고 반영 지연으로 품절 상품이 계속 판매된다.
- 채널 API 장애가 내부 주문 처리까지 연쇄 중단시킨다.

## 검토 체크리스트

- [ ] 내부 SKU와 외부 상품 코드 매핑이 분리됐는가?
- [ ] 외부 주문 수집이 멱등한가?
- [ ] 재고 동기화 지연과 API 장애를 감시하는가?
- [ ] 순서가 바뀐 재고·가격 전송이 최신 값을 덮어쓰지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제20조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 통신판매중개자는 자신이 거래 당사자가 아님을 미리 고지하고(제1항), 사업자인 중개의뢰자의 신원정보를 확인해야 하며(제2항), 분쟁 해결을 위한 조치를 신속히 해야 한다(제3항)는 원문을 확인했다. 채널·판매자별 상품과 주문의 귀속을 식별자로 분리하는 근거로 쓴다. 채널 재고 동기화 방식에 대한 근거는 아니다.

### 전자상거래 등에서의 소비자보호에 관한 법률 제13조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=282793&efYd=20260721
- type: official-documentation
- sourceVersion: 법률 제21312호; 시행 2026-07-21
- publishedAt: 2026-01-20
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 재화등의 공급자와 판매자의 상호·대표자·연락처를 표시·고지해야 한다(제2항제1호)는 원문을 확인했다.

## 태그

- distribution
- channel
- seller
- marketplace
- sync
- adapter

## 검색 표현

- 오픈마켓 연동
- 멀티 채널 재고
- 판매자 상품 동기화
- 외부 주문 수집
- marketplace integration
