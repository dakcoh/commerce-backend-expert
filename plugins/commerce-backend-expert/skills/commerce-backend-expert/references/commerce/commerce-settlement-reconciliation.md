# 정산: 주문 합계가 아니라 거래 원장으로 계산한다

- id: commerce-settlement-reconciliation
- domain: commerce
- category: settlement
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 거래별 집계·부담 주체 구분·업무키 멱등·지급 후 반품 보정을 대규모유통업법 제8조, 국세기본법 제85조의3 원문 범위와 대조했다. 정산 항목이 원 주문 라인·거래를 참조하는지 확인하는 항목을 체크리스트에 추가했다. 오픈마켓 중개 거래의 정산 기한과 실제 지급 계약은 미검증이다.
- jurisdiction: KR

## 요약

정산은 판매, 수수료, 할인 분담, 배송비, 환불을 근거 거래별로 집계하고 대사해야 한다.

## 적용 조건

- 판매·수수료·할인 분담·배송비·환불을 거래별로 집계해 판매자 정산액을 계산한다.

## 적용하지 않는 조건

- 배치의 멱등성·재시작은 `settlement-cycle`, 확정 후 금액·건수 대사는 `settlement-integrity`, 이체 실행은 `settlement-payout`이 다룬다.
- 세금 처리는 `settlement-tax`가 다룬다.

## 전제

- 정산 항목이 원 주문 라인과 원 거래를 참조할 수 있다.
- 판매금액의 포함 항목, 수수료, 판매자 부담 할인, 귀속 배송비가 계약으로 정의되어 있다.

## 업무 맥락

입점 판매자나 브랜드가 있으면 플랫폼은 누구에게 얼마를 지급해야 하는지 설명할 수 있어야 한다.
이미 지급한 주문의 반품은 다음 정산 주기에 음수 공제로 반영될 수 있다.

## 반드시 지켜야 할 원칙

- 판매금액의 할인·세금 포함 여부와 수수료·반품·판매자 부담 할인·귀속 배송비를 정의해 확정 순액을 검증한다. 이미 반영한 공제를 두 번 차감하지 않는다.
- 정산 항목은 원 주문 라인과 원 거래를 참조한다.
- 배치는 재실행해도 중복 지급되지 않도록 멱등해야 한다.

## 권장 흐름

- 정산 기준일과 판매자별 정산 주기를 결정한다.
- 정산 대상 거래를 cursor 기반으로 수집한다.
- 항목별 지급액과 공제액을 계산하고 검증한다.
- 지급 결과와 이후 반품 공제를 별도 원장으로 남긴다.

## 기술 구현 참고

- settlement, settlement_item, settlement_adjustment를 분리한다.
- 실행 ID는 추적용으로 두고 판매자·원 거래 라인·정산 항목·종류 등 재실행에도 유지되는 업무키를 UNIQUE·조건부 갱신으로 원자적 확정한다.
- chunk 결과와 체크포인트는 함께 커밋하거나 안정적인 업무키로 재처리해 커밋 경계 차이와 두 워커 경합을 견딘다.
- 명세 확정액·보정·성공 지급 누계·보류·미지급 잔액을 분할/합산 지급 배부와 연결해 대사한다. 정산 멱등성만으로 외부 송금 중복 방지를 대신하지 않는다.
- 금액 합계, 건수, 누락, 중복을 자동 대사한다.

## 실패 시나리오

- 배치 재실행으로 판매자에게 두 번 지급한다.
- 플랫폼 부담 쿠폰을 판매자에게 잘못 공제한다.
- 정산 이후 반품을 계약상 보정·상계·회수에 반영하지 않는다.

## 검토 체크리스트

- [ ] 부담 주체별 할인과 수수료를 구분하는가?
- [ ] 정산 배치가 멱등한가?
- [ ] 지급 전후 자동 대사와 음수 공제가 있는가?
- [ ] 정산 항목이 원 주문 라인과 원 거래를 참조해 지급액을 거래 단위로 설명할 수 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제8조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 특약매입·위탁판매 등은 월 판매마감일부터 40일, 직매입은 상품수령일부터 60일 안에 대금을 지급하고, 늦으면 고시 이율의 지연이자를 지급하며 상품권·물품으로 지급할 수 없다(제1항~제4항)는 원문을 확인했다. 정산 대상 거래의 마감일·지급 기한을 거래별로 추적하는 근거다. 제2조의 대규모유통업자 거래에만 적용되며 오픈마켓 중개 거래의 정산 기한은 확인하지 않았다.

### 국세기본법 제85조의3

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=289999&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21987호; 시행 2026-10-02
- publishedAt: 2026-09-29
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 모든 거래에 관한 장부와 증거서류를 갖추고, 법정신고기한이 지난 날부터 5년간 보존하며 전산으로 작성할 수 있다(제1항~제3항)는 원문을 확인했다. 정산 항목이 원 주문 라인과 원 거래를 참조해야 하는 근거로 쓴다.

## 태그

- settlement
- reconciliation
- seller
- fee
- deduction
- batch

## 검색 표현

- 판매자 정산
- 정산 원장
- 정산 대사
- 중복 지급
- seller settlement
