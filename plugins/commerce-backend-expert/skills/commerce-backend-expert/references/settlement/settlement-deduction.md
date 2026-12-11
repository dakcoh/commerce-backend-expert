# 정산 공제 항목 처리

- id: settlement-deduction
- domain: settlement
- category: deduction
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 공제 포함 항목·부담 주체·정책 버전·지급 후 반품 보정을 대규모유통업법 제7조·제11조, 부가가치세법 제29조 원문 범위와 대조했다. 계약에 없는 공제를 차감하지 않는지 확인하는 항목을 체크리스트에 추가했다. 개별 셀러 계약의 공제 조항은 미검증이다.
- jurisdiction: KR

## 요약

정산 공제는 판매금액의 포함 항목과 부담 주체·적용 정책을 정의해 중복 차감을 막고 지급 후 반품·음수 잔액을 원 거래에 연결한다

## 적용 조건

- 정산액에서 수수료·분담금·반품·보정을 공제해 확정 순액을 계산한다.

## 적용하지 않는 조건

- 반품·분쟁에 따른 산정 제외나 지급 보류는 `settlement-hold`, 세금 처리는 `settlement-tax`가 다룬다.

## 전제

- 매출 기초액·수수료율·분담 비율의 계약상 정책 버전을 원 거래별로 저장할 수 있다.

## 구현 가이드

- 정산 확정 순액은 계약상 매출 기초액에 판매자 귀속 배송비 등을 더하고 아직 반영하지 않은 반품·수수료·판매자 부담 할인 등을 공제한다. 할인·세금이 이미 포함된 기초액인지 정의해 중복 공제하지 않는다
- 수수료와 분담금은 원 거래에 적용되는 계약·정책 버전과 계산 기준을 저장한다. 과거 거래를 현재 요율로 무조건 재계산하지 않는다
- 지급 전후 반품은 원 거래·원 명세·원 지급을 참조하는 보정 원장으로 기록한다. 다음 주기 공제·상계·별도 회수 등은 계약에 따라 선택하며 확정 명세를 덮어쓰지 않는다
- 프로모션 분담금: 플랫폼 부담분 vs 셀러 부담분 비율 계산 필요
- 쿠폰 분담금은 발행 주체와 실제 비용 부담 주체를 구분해 주문 당시 부담 배부를 따른다
- 공제 후 금액이 음수(-)가 될 수 있음 → 다음 정산 주기로 이월하거나 셀러에게 별도 청구
- 수수료 계산 단위(주문 라인별 또는 정산 합계)와 원 단위 처리 방식을 계약대로 고정한다. 계산 단위가 다르면 같은 거래도 합계가 달라진다

## 피해야 할 패턴

- 공제 후 음수 케이스 미처리 — 정산액 오류 발생
- 쿠폰/프로모션 분담금 비율 미계산 — 정산액 불일치

## 검토 체크리스트

- [ ] 이미 정산·지급된 건의 반품을 원 거래와 연결해 계약상 보정·상계·회수하는가?
- [ ] 쿠폰/프로모션 분담금 비율 계산 로직이 있는가?
- [ ] 정산 공제 후 음수 발생 케이스가 처리됐는가?
- [ ] 수수료 계산 단위와 원 단위 처리 방식이 계약과 일치하는가?
- [ ] 모든 공제가 계약·정책 버전과 근거 거래에 연결되고, 계약에 없는 공제는 차감하지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/settlement.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제7조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 납품받은 상품의 대금은 계약과 다른 상품·납품업자 귀책의 훼손·하자 등 정당한 사유가 있을 때 합리적 기간 안에서만 감액할 수 있다(제1항)는 원문을 확인했다. 계약에 없는 공제를 금지하고 공제마다 근거 거래와 사유를 남기는 근거로 쓴다. 제2조의 대규모유통업자와 그 납품업자등 거래에만 적용된다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제11조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 판매촉진비용은 사전 서면 약정 없이 납품업자등에게 부담시킬 수 없고 납품업자등의 분담은 100분의 50을 넘을 수 없다(제1항~제4항)는 원문을 확인했다. 쿠폰·프로모션 분담금을 주문 당시 약정·정책 버전으로 계산하는 근거다. 자발적 요청 행사는 예외(제5항)다.

### 부가가치세법 제29조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=276117&efYd=20260102
- type: official-documentation
- sourceVersion: 법률 제21065호; 시행 2026-01-02
- publishedAt: 2025-10-01
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 환입된 재화의 가액은 공급가액에 포함하지 않는다(제5항제2호)는 원문을 확인했다. 지급 후 반품을 원 거래에 연결해 보정해야 하는 세무 측 근거다.

## 태그

- settlement
- deduction
- fee
- refund
- promotion

## 검색 표현

- 정산 공제
- 수수료 차감
- 판매자 부담 할인
- 음수 정산
- 마이너스 정산
- settlement deduction
