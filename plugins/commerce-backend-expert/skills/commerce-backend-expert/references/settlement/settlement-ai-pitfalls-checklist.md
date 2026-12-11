# 정산 구현 체크리스트

- id: settlement-ai-pitfalls-checklist
- domain: settlement
- category: checklist
- severity: info
- status: active
- reviewLevel: unreviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: not-recorded
- lastReviewedAt: not-recorded
- changeNote: not-recorded
- jurisdiction: KR

## 요약

정산 구현 완료 후 반드시 점검할 체크리스트

## 적용 조건

- 정산 산정·확정·지급 구현을 마친 뒤 완료 전에 누락을 점검한다.

## 적용하지 않는 조건

- 체크 항목은 근거 규칙을 대체하지 않는다. 항목의 조건과 예외는 `settlement-cycle`·`settlement-timing`·`settlement-integrity`·`settlement-payout`에서 확인한다.
- 체크리스트 통과는 실제 DB·PG·사업 정책을 검증한 결과가 아니다.

## 전제

- 점검할 코드와 테스트, 정산 기준 이벤트와 지급 조건이 정의된 계약을 확인할 수 있다.

## 검토 체크리스트

- [ ] 정산 기준일 유형(구매 확정/배송 완료/결제 완료)이 명확히 정의됐는가?
- [ ] 산정 기준일·확정일·예정/실제 지급일과 영업일 조정 정책이 구분되는가?
- [ ] 정산 배치에 멱등성 처리가 있는가? (중복 실행 방지)
- [ ] 대용량 주문 처리 시 페이징이 적용됐는가?
- [ ] 이미 정산·지급된 건의 반품을 원 거래와 연결해 계약상 보정·상계·회수하는가?
- [ ] 쿠폰/프로모션 분담금 비율 계산 로직이 있는가?
- [ ] 정산 공제 후 음수 발생 케이스가 처리됐는가?
- [ ] 정산 완료 후 금액/건수 정합성 검증 로직이 있는가?
- [ ] 타임존(UTC/KST)이 일관되게 적용됐는가?
- [ ] 정산 상태 전이 흐름이 정의됐는가? (UNSETTLED → SETTLED)
- [ ] 정산 명세가 생성 시점의 요율·금액을 스냅샷으로 박제하는가?
- [ ] 정산에 공급가액·부가세가 분리되고 과세·면세·포함/별도 정책이 기록되는가?
- [ ] 원천징수 적용 대상·소득 유형·의무자와 최신 공식 근거를 확인했는가?
- [ ] 반품/클레임/분쟁의 산정 제외와 지급 보류를 계약에 따라 구분하는가?
- [ ] 정산 확정과 실제 이체가 분리되고 지급이 멱등한가? (이중 이체 방지)
- [ ] 실행 ID가 달라도 같은 업무키의 효과를 한 번만 확정하는가?
- [ ] 명세·보정·성공 지급 누계·미지급 잔액을 분할/이월과 중복 공제 없이 대사하는가?
- [ ] 미확정 지급 확보액을 보존하고 동일 시도를 조회한 뒤 확정하는가?
- [ ] 수수료 계산 단위와 원 단위 처리 방식이 계약과 일치하는가?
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

### 대규모유통업에서의 거래 공정화에 관한 법률 제8조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=288601&efYd=20261002
- type: official-documentation
- sourceVersion: 법률 제21857호; 시행 2026-10-02
- publishedAt: 2026-08-04
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 특약매입·위탁판매 등은 월 판매마감일부터 40일, 직매입은 상품수령일부터 60일 안에 대금을 지급하고, 늦으면 고시 이율의 지연이자를 지급하며 상품권·물품으로 지급할 수 없다(제1항~제4항)는 원문을 확인했다. 정산 대상 거래의 마감일·지급 기한을 거래별로 추적하는 근거다. 제2조의 대규모유통업자 거래에만 적용되며 오픈마켓 중개 거래의 정산 기한은 확인하지 않았다.

### 부가가치세법 시행령 제70조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=283641&efYd=20260227
- type: official-documentation
- sourceVersion: 대통령령 제36133호; 시행 2026-02-27
- publishedAt: 2026-02-27
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 환입·계약 해지 등으로 금액이 바뀌면 처음 세금계산서를 고치지 않고, 사유 발생일을 작성일로 하고 처음 작성일을 비고에 적은 수정세금계산서를 음(陰) 또는 추가 금액으로 새로 발급한다(제1항제1호~제3호)는 원문을 확인했다. 확정 명세를 덮어쓰지 않고 원 명세를 참조하는 보정 명세를 추가하는 설계의 세무 측 근거다. 정산 명세 자체가 세금계산서인지는 사업 구조에 따라 다르며 확인하지 않았다.

## 태그

- checklist
- pitfalls
- settlement
- review

## 검색 표현

- 정산 체크리스트
- 정산 점검표
- settlement checklist
