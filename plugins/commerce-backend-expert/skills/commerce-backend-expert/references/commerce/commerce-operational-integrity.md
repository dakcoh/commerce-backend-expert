# 운영 정합성: 이벤트, 배치, 수동 조치를 추적 가능하게 만든다

- id: commerce-operational-integrity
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

장애가 없다고 가정하지 말고 중복, 지연, 순서 역전, 수동 보정을 운영 가능한 형태로 설계한다.

## 적용 조건

- 이벤트·배치·수동 조치가 중복·지연·순서 역전될 수 있는 상태에서 운영 중 정합성을 맞춘다.

## 적용하지 않는 조건

- 고객 영향 지표와 장애 대응은 `commerce-ops-slo-incident`, 이벤트 발행·중복 소비의 구현은 `spring-commerce-events-outbox`가 다룬다.

## 전제

- 핵심 상태 변경에 correlation ID·원인·행위자·시각을 남길 수 있다.
- 주기적 대사로 누락과 중복을 탐지할 지표를 정의할 수 있다.

## 업무 맥락

이커머스 장애는 한 번의 예외보다 조용한 데이터 불일치가 더 위험하다.
결제는 성공했는데 주문이 멈추거나, 재고는 예약됐는데 만료되지 않거나,
정산 대상 주문이 누락되는 상황을 탐지하고 복구할 수 있어야 한다.

## 반드시 지켜야 할 원칙

- 외부 요청과 이벤트 소비는 멱등하게 처리한다.
- 핵심 상태 변경에는 correlation ID, 원인, 행위자, 시각을 남긴다.
- 자동 복구와 수동 보정 모두 감사 로그를 남긴다.
- 순서가 바뀐 이벤트는 상태 버전이나 원 사건 시각으로 판단해, 늦게 도착한 오래된 이벤트가 최신 상태를 덮어쓰지 않게 한다.

## 권장 흐름

- 핵심 지표와 불일치 조건을 정의한다.
- 주기적인 대사 작업으로 누락과 중복을 탐지한다.
- 재처리 큐와 운영자 보정 절차를 제공한다.
- 보정 결과를 원장과 감사 로그에 남긴다.

## 기술 구현 참고

- Outbox 패턴으로 DB 상태 변경과 이벤트 발행 간 유실을 줄인다.
- Consumer는 at-least-once 전달을 전제로 멱등하게 구현한다.
- DLQ, 재처리 횟수 제한, 운영 알람, runbook을 준비한다.

## 실패 시나리오

- 이벤트 중복 전달로 재고와 포인트가 두 번 변경된다.
- DB 반영 후 이벤트 발행 전에 장애가 발생한다.
- 운영자가 직접 값을 수정해 원인과 영향 범위를 알 수 없다.

## 검토 체크리스트

- [ ] 핵심 이벤트 소비자가 멱등한가?
- [ ] Outbox 또는 동등한 유실 방지 장치가 있는가?
- [ ] 대사 배치, DLQ, 수동 보정 감사 로그가 있는가?
- [ ] 늦게 도착한 오래된 이벤트가 최신 상태를 덮어쓰지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Microsoft Azure Architecture Center — Compensating Transaction pattern

- source: https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 실패 단계의 진행 상황을 기록해 실패 지점부터 재개하고, 단계가 여러 번 실행될 수 있으므로 멱등하게 정의하며, 수동 개입만이 복구 수단일 때는 실패 사유를 담은 경보를 올려야 한다는 원문을 확인했다. 중복·지연·수동 보정을 운영 가능한 형태로 설계하는 근거로 쓴다.

### AWS Prescriptive Guidance — Transactional outbox pattern

- source: https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: DB 쓰기와 메시지 발행의 이중 쓰기 문제, 발행 측 중복 메시지에 대한 소비자 멱등 처리, DB 갱신 순서대로 발행해야 한다는 원문을 확인했다. 순서 역전과 중복 수신을 전제로 설계해야 하는 근거다.

## 태그

- operations
- integrity
- outbox
- idempotency
- dlq
- audit

## 검색 표현

- 수동 보정
- 운영 정합성
- 이벤트 순서 역전
- 중복 처리
- manual correction
