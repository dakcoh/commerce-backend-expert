# 낙관락 (Optimistic Lock)

- id: concurrency-optimistic
- domain: inventory
- category: concurrency
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Codex (AI 문서 검토)
- lastReviewedAt: 2026-10-24
- changeNote: flush·commit 충돌과 rollback-only 이후 새 트랜잭션 재시도 조건을 검토했다. 운영 DB의 경합·성능은 미검증이다. 2026-12-10: 적용·비적용·전제 조건을 규칙 본문과 인접 규칙의 범위로 구체화했다(AI 작성, 사람 검토 전).
- jurisdiction: KR

## 요약

충돌이 드문 환경에서 버전 비교로 갱신 손실을 감지하고 제한된 재시도로 재고 동시성을 제어하는 방식

## 적용 조건

- 같은 재고 행을 동시에 갱신하지만 충돌이 드물어 버전 비교와 제한된 재시도로 갱신 손실을 감지한다.

## 적용하지 않는 조건

- 한정 수량·인기 상품처럼 충돌이 잦은 재고에는 재시도가 폭증하므로 `concurrency-pessimistic`을 검토한다.
- 여러 DB·외부 시스템에 걸친 경쟁이나 분산 락은 `concurrency-distributed`가 다룬다.

## 전제

- 재고 행에 버전 컬럼을 둘 수 있고 충돌 시 새 트랜잭션에서 재시도할 수 있다.
- 재시도 횟수와 대기 한도를 정할 수 있다.

## 구현 가이드

- @Version private Long version; 으로 적용
- 충돌이 드문 경우(재고 여유, 동시 주문 적음)에 사용
- 명시적 비관락을 먼저 잡지 않고 버전으로 충돌을 감지한다. UPDATE 과정의 DB 잠금까지 없어지는 것은 아니며 성능은 경합과 DB 동작에 따라 측정한다
- 버전 충돌은 flush나 commit 때 발생할 수 있고 해당 트랜잭션은 rollback-only가 된다. 재시도 가능한 충돌은 기존 트랜잭션 종료 후 새 트랜잭션·영속성 컨텍스트에서 다시 조회하고 backoff와 상한(예: 3회)을 적용한다. 재고 부족 같은 확정 거부는 충돌 재시도와 구분한다

## 피해야 할 패턴

- 재시도 횟수 제한 없으면 무한 루프 위험
- 충돌이 잦은 환경(한정 수량, 동시 요청 폭증)에 낙관락 적용 시 재시도 폭증

## 검토 체크리스트

- [ ] 재시도 횟수에 상한이 있는가?
- [ ] 동시 요청에 DB 조건부 갱신·제약 또는 적절한 락 등 동시성 제어가 적용됐는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/inventory.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Jakarta Persistence — Optimistic Locking

- source: https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2.html
- type: official-documentation
- sourceVersion: 3.2
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 낙관락 검사 시점·OptimisticLockException의 rollback과 잠금 힌트 이식성 참고다. 운영 DB 성능·정합성 검증은 아니다.

### Spring Framework — Transaction Propagation

- source: https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html
- type: official-documentation
- sourceVersion: 7.0.10
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: REQUIRED의 물리 트랜잭션 공유와 rollback-only 전파 참고다. PG·Redis 효과는 로컬 롤백으로 취소되지 않는다.

## 태그

- concurrency
- optimistic-lock

## 검색 표현

- lost update
- 갱신 손실
- version conflict
- 낙관적 락
