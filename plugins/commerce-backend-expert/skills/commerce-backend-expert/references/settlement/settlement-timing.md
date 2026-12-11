# 정산 시점과 정산 기준일 처리

- id: settlement-timing
- domain: settlement
- category: timing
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

정산 산정 기준일·대상 기간·확정일과 예정 지급일·실제 지급일을 구분하고 영업일 조정은 계약상 해당 단계에만 적용한다

## 적용 조건

- 정산 대상 기간·산정 기준일·확정일·지급일과 영업일 조정을 정의한다.

## 적용하지 않는 조건

- 배치 실행의 멱등성·재시작은 `settlement-cycle`, 금액·건수 대사는 `settlement-integrity`가 다룬다.

## 전제

- 산정 기준 이벤트와 영업일 조정을 적용할 단계가 계약으로 정해져 있다.

## 구현 가이드

- 산정 기준일은 구매 확정·배송 완료·결제 완료 등 계약상 기준 이벤트로 정하고, 정산 대상 기간·확정일·예정 지급일·실제 지급일은 각각 기록한다
- 주말 거래의 산정 기준일을 은행 영업일로 무조건 옮기지 않는다. 주말/공휴일 조정은 계약이 정한 확정 또는 지급 단계와 영업일 달력에 적용한다
- 기준 기간은 업무 타임존과 시작 포함·끝 제외 경계를 명시하고 원 거래 시각과 수집 시각을 구분한다
- 부분 취소·지연 유입·기준 기간 종료 후 반품은 원 거래를 참조한 보정과 적용 주기를 계약에 따라 결정한다
- 대규모유통업자가 특약매입·위수탁 거래로 판매대금을 받아 관리하거나 매장임차인의 판매대금을 관리하면 월 판매마감일부터 40일, 직매입은 상품 수령일부터 60일 안에 지급해야 하고 넘기면 이자를 낸다(대규모유통업법 제8조). 회사가 대규모유통업자에 해당하는지와 오픈마켓 중개 정산에 적용되는지는 법무 검토로 정한다

## 피해야 할 패턴

- 환불 가능 기간 전 지급하는 계약인데도 후속 반품 보정·회수 경로를 정의하지 않음
- 산정 기준일과 지급일을 혼동하거나 계약상 영업일 조정을 누락
- 부분 취소된 주문의 정산 금액 재계산 누락

## 검토 체크리스트

- [ ] 정산 기준일 유형(구매 확정/배송 완료/결제 완료)이 명확히 정의됐는가?
- [ ] 산정 기준일·확정일·예정/실제 지급일과 영업일 조정 정책이 구분되는가?
- [ ] 법정 지급 기한(대규모유통업법 제8조 등)이 적용되는지 확인하고 지급 예정일이 그 기한을 넘지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/settlement.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제2조·제8조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 대규모유통업자의 정의(소매업종 매출액 1천억원 이상 또는 매장면적 3천제곱미터 이상), 특약매입·위수탁·매장임차 판매대금의 월 판매마감일부터 40일 지급, 직매입 대금의 수령일부터 60일 지급과 초과 시 이자 의무 원문을 확인했다. 확인한 본문에서 온라인 중개거래의 정산 기한 조항은 찾지 못했다.

## 태그

- settlement
- timing
- purchase-confirm
- delivery

## 검색 표현

- 정산 기준일
- 구매확정 정산
- 정산 예정일
- 영업일 정산
- settlement date
