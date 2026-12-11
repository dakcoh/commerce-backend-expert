# Saga 패턴 (주문-결제-재고 정합성)

- id: saga-pattern
- domain: inventory
- category: consistency
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 보상·피벗·재시도 단계, 보상 실패 기록, 아웃박스와 소비자 멱등을 Microsoft·AWS 문서 원문과 대조했다. 주제와 무관한 재고 부족 메시지 항목을 보상 멱등성과 피벗 이후 재시도 항목으로 바꿨다. 실제 메시지 브로커의 순서·중복 보장은 미검증이다.
- jurisdiction: KR

## 요약

여러 로컬 트랜잭션에 걸친 작업은 Saga 보상과 Outbox 발행·소비자 멱등성·대사를 조합해 실패 후 정합성을 회복한다

## 적용 조건

- 주문·결제·재고처럼 여러 로컬 트랜잭션에 걸친 작업이 중간에 실패할 수 있다.

## 적용하지 않는 조건

- 단일 DB의 로컬 트랜잭션으로 충분하면 Saga가 필요 없다. MSA라는 배포 형태만으로 Saga를 요구하지 않는다.
- 이벤트 발행과 중복 소비의 구현 세부는 `spring-commerce-events-outbox`가 다룬다.

## 전제

- 각 단계의 보상(해제·취소)과 재시도가 멱등이 되도록 업무키를 둘 수 있다.
- 미확정 결제를 원 거래 조회나 검증된 웹훅으로 확정할 수 있다.

## 구현 가이드

- 단일 DB 로컬 트랜잭션으로 충분한지 먼저 확인한다. MSA라는 배포 형태만으로 Saga를 요구하지 않는다
- 예약형 정상 흐름 예시: 주문 생성 → 재고 예약 → 결제 요청 → 결제 성공 → 재고 확정 차감 → 주문 완료; 즉시 차감형은 해당 재고 모델의 확보·보상으로 대체한다
- 실패 보상(Compensation) 예시: 결제 실패 확정 → 해당 재고 작업의 해제 또는 복구 → 주문 취소. 결제 응답 유실은 실패로 단정하지 않고 대사한다
- Outbox는 로컬 상태와 발행할 이벤트 기록을 같은 로컬 트랜잭션에 저장하고 별도 발행자가 재시도하도록 한다. 업무 보상 완료를 자동 보증하지 않는다
- 소비자는 at-least-once 전달을 전제로 멱등하게 처리하고, 보상 재시도·실패 상태·대사·운영자 개입 경로를 기록한다
- 결제 성공 뒤 재고 확정이 실패하면 결제 취소·환불을 보상으로 실행한다. 보상도 외부 호출이라 실패하거나 결과가 불명확할 수 있으므로 같은 업무키로 재시도하고 대사한다

## 피해야 할 패턴

- 로컬 @Transactional만으로 외부 시스템 변경까지 원자적으로 롤백된다고 가정
- 보상 트랜잭션 정의 누락 시 결제 실패 후 재고가 예약된 채 방치
- Outbox 발행 성공을 소비자 처리 또는 업무 보상 완료와 동일하게 취급

## 검토 체크리스트

- [ ] 여러 로컬 트랜잭션에 걸친 작업이라면 멱등 보상·재시도·대사 경로가 있는가?
- [ ] 보상 단계가 멱등하고, 되돌릴 수 없는 단계(피벗) 이후는 보상 대신 재시도로 완료하는가?
- [ ] 보상 단계의 실패·미확정 상태가 기록되고 운영자에게 보이는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/inventory.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Microsoft Azure Architecture Center — Saga design pattern

- source: https://learn.microsoft.com/en-us/azure/architecture/patterns/saga
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 로컬 트랜잭션을 순서대로 실행하고 실패하면 앞선 단계를 보상 트랜잭션으로 되돌린다는 정의, 보상 가능·피벗·재시도 가능 트랜잭션의 구분, 재시도 단계는 멱등이어야 한다는 점, 보상 트랜잭션도 실패할 수 있다는 한계와 서비스 사이에 격리가 없어 생기는 데이터 이상(semantic lock 등 대응책)을 확인했다.

### Microsoft Azure Architecture Center — Compensating Transaction pattern

- source: https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 보상 트랜잭션은 시스템을 원래 상태로 돌리는 것이 아니라 완료된 단계의 효과를 상쇄하며, 실패할 수 있으므로 진행 상황을 기록해 실패 지점부터 재개하고 각 단계를 멱등 명령으로 정의하며, 수동 개입이 필요하면 상세 정보와 함께 경보를 올려야 한다는 원문을 확인했다.

### AWS Prescriptive Guidance — Transactional outbox pattern

- source: https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: DB 쓰기와 이벤트 발행을 같은 트랜잭션의 아웃박스 테이블로 원자화하고, 발행 서비스가 중복 메시지를 보낼 수 있으므로 소비자가 처리한 메시지를 추적해 멱등하게 처리하며, DB 갱신 순서대로 발행해야 한다는 원문을 확인했다. AWS 서비스별 구현 예시는 이 규칙의 근거로 쓰지 않는다.

## 태그

- saga
- consistency
- distributed-transaction
- outbox

## 검색 표현

- 사가
- 보상 트랜잭션
- 분산 트랜잭션
- 결제는 됐는데 주문 없음
- compensating transaction
