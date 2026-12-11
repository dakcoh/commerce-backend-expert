# 정산 명세서 — 시점 스냅샷으로 박제한다

- id: settlement-statement
- domain: settlement
- category: statement
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 확정 스냅샷·append-only 보정 명세·명세와 지급 원장 대사를 부가가치세법 시행령 제70조, 부가가치세법 제71조, 대규모유통업법 제6조 원문 범위와 대조했다. 수정 사항은 없다. 정산 명세가 세금계산서 증빙에 해당하는지는 사업 구조별 세무 검토 대상이다.
- jurisdiction: KR

## 요약

정산 명세서는 매번 재계산하지 말고 정산 확정 시점의 금액·요율을 불변 스냅샷으로 저장해야 한다

## 적용 조건

- 확정된 정산 금액을 셀러에게 보여 주는 명세서를 생성하거나 조회한다.

## 적용하지 않는 조건

- 정산 금액을 산정하는 배치는 `settlement-cycle`, 명세·보정·지급·잔액의 대사 검증은 `settlement-integrity`가 다룬다.

## 전제

- 확정 시점의 요율과 분담률을 명세와 함께 저장할 수 있다.
- 셀러가 본인 명세만 조회하도록 소유권을 검증할 수 있다.

## 구현 가이드

- 명세 구성: 정산 ID + 셀러 ID + 정산 기준 기간 + 원 거래 라인(판매금액·수수료·공제) + 확정 순액 breakdown. 명세의 금액이 실제 이체액과 같은 범위인지 정의한다
- 스냅샷 저장: 명세 생성 시점의 수수료율, 쿠폰/프로모션 분담률, 적용 금액을 컬럼에 그대로 기록 — 이후 정책이 바뀌어도 과거 명세는 불변
- 판매·반품·수수료·분담금·배송비·세금의 포함/제외를 항목별로 명시해 할인·공제를 중복 반영하지 않는다
- 셀러 조회 API: 본인 정산 명세만 조회(소유권 검증), 기간·상태 필터, cursor 페이징
- 명세-원장 정합성: 기초 이월 + 명세 확정액 + 보정액 - 명세 후 별도 확정 공제 = 성공 지급 누계 + 기말 정산 잔액. 확정 순액에 이미 포함한 세금·상계를 다시 공제하지 않는다
- 분할 지급·합산 지급은 명세와 지급 원장의 배부 링크로 대사한다. 양수 기말 잔액의 미지급 잔액·보류·진행 중 이체·차기 이월을 구분하고 음수는 회수·상계 잔액으로 관리한다
- 명세는 생성 후 수정 불가(append-only) — 정정이 필요하면 보정 명세를 새로 발행

## 피해야 할 패턴

- 명세를 조회할 때마다 현재 요율로 재계산 — 수수료율이 바뀌면 과거 명세 금액이 흔들려 셀러 분쟁 발생
- 명세 라인 없이 합계 금액만 저장 — 셀러가 '왜 이 금액인지' 검증 불가, CS 폭증
- 명세를 가변(mutable) 레코드로 두고 in-place 수정 — 감사 추적 불가, 정정 이력 소실

## 검토 체크리스트

- [ ] 정산 명세가 생성 시점의 요율·금액을 스냅샷으로 박제하는가?
- [ ] 명세에 주문별 라인과 공제 breakdown이 남는가?
- [ ] 명세·보정·성공 지급 누계·미지급 잔액을 분할/이월과 중복 공제 없이 대사하는가?
- [ ] 셀러 명세 조회에 소유권 검증이 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/settlement.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### 부가가치세법 시행령 제70조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=283641&efYd=20260227
- type: official-documentation
- sourceVersion: 대통령령 제36133호; 시행 2026-02-27
- publishedAt: 2026-02-27
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 환입·계약 해지 등으로 금액이 바뀌면 처음 세금계산서를 고치지 않고, 사유 발생일을 작성일로 하고 처음 작성일을 비고에 적은 수정세금계산서를 음(陰) 또는 추가 금액으로 새로 발급한다(제1항제1호~제3호)는 원문을 확인했다. 확정 명세를 덮어쓰지 않고 원 명세를 참조하는 보정 명세를 추가하는 설계의 세무 측 근거다. 정산 명세 자체가 세금계산서인지는 사업 구조에 따라 다르며 확인하지 않았다.

### 부가가치세법 제71조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=276117&efYd=20260102
- type: official-documentation
- sourceVersion: 법률 제21065호; 시행 2026-01-02
- publishedAt: 2025-10-01
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 납부세액 관련 모든 거래사실을 장부에 기록하고, 장부와 발급·수취한 세금계산서를 확정신고 기한 후 5년간 보존한다(제1항·제3항)는 원문을 확인했다.

### 대규모유통업에서의 거래 공정화에 관한 법률 제6조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 대규모유통업자는 계약 사항을 적은 서면을 교부하고, 계약이 끝난 날부터 5년간 납품업자등과의 거래 서류를 보존해야 한다(제1항·제8항)는 원문을 확인했다. 보존 대상 서류의 세부 범위(시행령)와 오픈마켓 중개 거래 적용 여부는 확인하지 않았다.

## 태그

- settlement
- statement
- snapshot
- immutable
- breakdown
- seller

## 검색 표현

- 정산서
- 과거 명세
