# 동시성 제어와 멱등성: DB 제약을 마지막 안전망으로 둔다

- id: spring-commerce-locking-idempotency
- domain: spring-commerce
- category: concurrency
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Codex (AI 문서 검토)
- lastReviewedAt: 2026-10-24
- changeNote: 요청 지문·진행 상태·rollback-only 밖의 재시도와 외부 부수효과 경계를 검토했다. 실제 트랜잭션·외부 연동은 미검증이다. 2026-12-10: 적용·비적용·전제 조건을 규칙 본문과 인접 규칙의 범위로 구체화했다(AI 작성, 사람 검토 전).
- jurisdiction: KR

## 요약

낙관락, 비관락, Redis를 상황에 맞게 선택하고 UNIQUE 제약과 멱등성 키를 함께 사용한다.

## 적용 조건

- Spring 애플리케이션에서 동시 요청이 같은 행이나 같은 업무키를 경쟁하며 락 방식과 DB 제약, 멱등성 키를 함께 선택해야 한다.

## 적용하지 않는 조건

- 재고 락 방식별 상세는 `concurrency-optimistic`·`concurrency-pessimistic`·`concurrency-distributed`, 결제 업무키 설계는 `payment-idempotency`가 다룬다.
- 트랜잭션 실패 뒤 재시도 정책은 `spring-resilience-retry-timeout`이 다룬다.

## 전제

- 최종 방어선으로 쓸 UNIQUE 같은 DB 제약을 정의할 수 있다.
- 락과 재시도가 적용되는 트랜잭션 경계가 분명하다.

## 업무 맥락

재고 차감, 결제 요청, 쿠폰 발급은 동시에 같은 자원을 변경한다.
애플리케이션의 사전 조회만으로는 중복 처리와 오버셀링을 막을 수 없다.

## Java Spring 구현 가이드

- 충돌이 드문 엔티티는 @Version 낙관락과 제한된 재시도를 사용한다.
- 충돌이 잦은 단일 DB 자원은 PESSIMISTIC_WRITE와 락 타임아웃을 검토한다.
- 선착순 발급은 DB 조건부 수량 차감과 발급 범위별 UNIQUE 제약을 같은 트랜잭션에서 처리할 수 있다. Redis Lua Script를 선택하면 DB 발급 원장과 영속 시도 기록, 실패 보상과 대사를 함께 설계한다.
- 멱등성 키에 요청 지문·처리 상태·결과를 함께 저장한다. 같은 키의 다른 요청은 거부하고, 처리 중·미확정과 확정 결과를 구분해 같은 업무만 재사용한다.
- 낙관락 예외로 rollback-only가 된 트랜잭션 안에서 루프를 돌리지 않는다. 기존 트랜잭션 종료 후 새 트랜잭션에서 다시 조회하며 외부 승인·지급을 로컬 재시도에 함께 반복하지 않는다.

## 피해야 할 패턴

- SELECT 후 애플리케이션 if 검사만으로 중복 처리를 막지 않는다.
- 재시도 횟수 제한 없는 낙관락 루프를 만들지 않는다.
- Redis 성공만으로 최종 원장 저장이 완료됐다고 간주하지 않는다.

## 검토 체크리스트

- [ ] 충돌 빈도에 맞는 락 전략을 선택했는가?
- [ ] UNIQUE 제약과 멱등성 키가 있는가?
- [ ] 재시도 횟수, backoff, 락 타임아웃이 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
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

### AWS Builders Library — Idempotent APIs

- source: https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 요청 식별·파라미터 불일치·재시도의 설계 참고다. 회사 정책이나 특정 PG 보장을 입증하지 않는다.

## 태그

- spring
- jpa
- version
- pessimistic-lock
- redis
- idempotency
- unique

## 검색 표현

- 낙관적 락
- @Version
- 유니크 제약
- 중복 요청 방어
- optimistic lock
- idempotency key
