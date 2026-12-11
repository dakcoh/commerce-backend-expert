# 운영 SLO와 장애 대응: 고객 영향 기준으로 감지하고 복구한다

- id: commerce-ops-slo-incident
- domain: commerce
- category: operations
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

CPU나 예외 수보다 주문 실패율, 결제 불명확 수, 재고 예약 지연처럼 고객 영향 지표를 SLO로 둔다.

## 적용 조건

- 주문·결제·재고·배송·정산의 핵심 여정에 고객 영향 지표(SLI·SLO)와 알림, 장애 대응 절차를 정한다.

## 적용하지 않는 조건

- 중복·지연·순서 역전을 정합성 있게 처리하는 설계는 `commerce-operational-integrity`가 다룬다.
- 애플리케이션 기동·롤아웃 점검은 `spring-deployment-health-rollout`, 테스트와 관측 구현은 `spring-commerce-testing-observability`가 다룬다.

## 전제

- 핵심 여정(주문 생성, 결제 승인, 재고 예약, 배송 생성, 정산 완료)별 SLI를 측정할 수 있다.
- 장애 후 보정한 주문을 감사할 수 있도록 기록을 남길 수 있다.

## 업무 맥락

이커머스 장애는 매출, 고객 신뢰, 정산 오류로 바로 이어진다.
단순 서버 생존 여부만 보면 결제 웹훅 지연, 예약 만료 실패, 정산 누락 같은 조용한 장애를 놓친다.

## 반드시 지켜야 할 원칙

- 핵심 여정별 SLI를 정의한다: 주문 생성, 결제 승인, 재고 예약, 배송 생성, 정산 완료.
- 알림은 고객 영향과 복구 행동이 있는 조건에 연결한다.
- 장애 대응 후 원인, 영향 범위, 보정 결과를 기록한다.

## 권장 흐름

- 핵심 사용자 여정과 시스템 불변식을 SLI로 정한다.
- SLO와 알림 임계값을 설정한다.
- 장애 발생 시 runbook에 따라 차단, 재처리, 보정, 고객 안내를 수행한다.
- 사후 분석에서 재발 방지 액션을 추적한다.

## 기술 구현 참고

- Micrometer 지표에 uncertain payments, expired reservations backlog, settlement mismatch count를 노출한다.
- 대시보드는 도메인별 상태와 최근 배치 지연을 함께 보여준다.
- runbook에는 담당자, 확인 쿼리, 재처리 명령, 고객 영향 판단 기준을 포함한다. 불일치 유형별 확인 쿼리와 보정 순서는 `commerce-ops-runbook`을 따른다.

## 실패 시나리오

- 서버는 정상인데 웹훅 큐가 쌓여 결제 완료 주문이 멈춘다.
- 알림이 너무 많아 실제 정산 불일치 알림을 놓친다.
- 장애 후 어떤 주문을 보정했는지 감사할 수 없다.

## 검토 체크리스트

- [ ] 도메인별 고객 영향 SLI/SLO가 정의되어 있는가?
- [ ] 알림에 명확한 runbook과 담당자가 연결되어 있는가?
- [ ] 장애 보정 결과와 영향 범위가 기록되는가?

## 관련 규칙

- [commerce-ops-runbook](../commerce/commerce-ops-runbook.md)
- [commerce-operational-integrity](../commerce/commerce-operational-integrity.md)

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Microsoft Azure Well-Architected Framework — Reliability metrics (RE:04)

- source: https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: SLO는 특정 고객 상호작용에 대한 측정 가능한 목표이고, 사용자·시스템 흐름을 비즈니스 중요도로 점수화해 신뢰성 목표를 정하며, 전체 SLO는 의존성의 합이 아니라 비즈니스 목표를 나타내야 한다는 원문을 확인했다. 주문 실패율·결제 미확정 수 같은 업무 흐름 지표를 SLO로 두는 근거로 쓴다.

### Microsoft Azure Well-Architected Framework — Health modeling

- source: https://learn.microsoft.com/en-us/azure/well-architected/design-guides/health-modeling
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 헬스 모델링은 비즈니스 맥락으로 모니터링 데이터를 해석해 정상·저하·비정상 상태를 정의하는 작업이며, 상태별 임계치를 비기능 요구사항에 맞춰 둔다는 원문을 확인했다.

## 태그

- operations
- slo
- incident
- runbook
- metrics
- reconciliation

## 검색 표현

- 장애 대응
- SLO 설정
- 운영 지표
- 장애 감지
- incident response
