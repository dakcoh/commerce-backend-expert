# 트랜잭션 경계: 짧고 명확하게 유지한다

- id: spring-commerce-transaction-boundary
- domain: spring-commerce
- category: transaction
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 외부 호출을 트랜잭션 밖으로 분리, PENDING·UNCERTAIN 기록, self-invocation 프록시 우회를 Spring 문서 범위와 대조했다. PG 처리 후 로컬 롤백에 따른 금액 불일치와 대사 항목은 #31 재분류 때 추가했다. 실제 PG 조회 계약은 미검증이다.
- jurisdiction: KR

## 요약

DB 트랜잭션 안에서 외부 API를 오래 기다리지 말고, 로컬 상태 변경과 외부 연동을 분리한다.

## 적용 조건

- DB 상태 변경과 외부 API 호출이 한 흐름에 있어 트랜잭션 범위를 정한다.

## 적용하지 않는 조건

- 낙관락 충돌 뒤의 재시도 경계와 외부 호출 재시도 정책은 `spring-resilience-retry-timeout`, 이벤트 발행은 `spring-commerce-events-outbox`가 다룬다.

## 전제

- 외부 API 호출 전후의 로컬 상태를 PENDING·UNCERTAIN 같은 상태로 기록할 수 있다.
- @Transactional을 public application service 메서드에 둘 수 있다.

## 업무 맥락

주문 처리 중 PG, 택배사, 외부 채널을 호출하면 응답 지연과 타임아웃이 발생할 수 있다.
긴 트랜잭션은 DB 커넥션과 락을 오래 점유해 주문 처리량을 떨어뜨린다.
PG 승인·환불을 로컬 트랜잭션 안에서 호출하면 PG는 처리했는데 로컬 커밋은 롤백되어 결제 금액과 주문 상태가 어긋날 수 있다.

## Java Spring 구현 가이드

- @Transactional은 public application service 메서드에 적용한다.
- 외부 API 호출 전후의 로컬 상태를 PENDING, UNCERTAIN 같은 상태로 기록한다.
- 외부 API 호출과 후속 처리는 Outbox, 이벤트, 스케줄러로 연결한다.
- readOnly = true를 조회 트랜잭션에 적용하되 실제 쓰기가 섞이지 않도록 한다.
- 같은 클래스 안에서 부른 @Transactional 메서드는 프록시를 거치지 않아 트랜잭션 설정이 적용되지 않는다. 경계가 필요한 메서드는 다른 빈의 공개 메서드로 호출한다.

## 피해야 할 패턴

- @Transactional 메서드 안에서 PG 응답을 장시간 기다리지 않는다.
- 같은 클래스 내부 호출로 @Transactional 프록시가 우회되는 구조를 만들지 않는다.
- 예외를 삼켜 롤백이 누락되게 하지 않는다.

## 검토 체크리스트

- [ ] 트랜잭션 안에 느린 외부 API 호출이 없는가?
- [ ] 실패와 타임아웃 상태를 DB에 남기는가?
- [ ] PG 처리 뒤 로컬 커밋이 실패하거나 응답이 불확정이면 PG 조회·대사로 로컬 상태를 맞추는가?
- [ ] self-invocation으로 트랜잭션 프록시를 우회하지 않는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Spring Framework — Using @Transactional

- source: https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html
- type: official-documentation
- sourceVersion: Spring Framework 7.1
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프록시 모드에서는 프록시를 거친 외부 호출만 가로채며 self-invocation에는 트랜잭션이 적용되지 않는다는 점, 메서드 가시성 규칙을 확인했다. 외부 API를 트랜잭션 밖으로 빼는 설계 판단은 이 문서가 다루지 않는다.

## 태그

- spring
- transaction
- transactional
- outbox
- timeout
- self-invocation

## 검색 표현

- 트랜잭션 경계
- 짧은 트랜잭션
- transaction boundary
- @Transactional
- 외부 호출 트랜잭션
