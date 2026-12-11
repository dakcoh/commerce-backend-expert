# DB 인덱스와 격리 수준: 조회 패턴과 정합성 위험을 함께 본다

- id: spring-database-index-isolation
- domain: spring-commerce
- category: persistence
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

인덱스는 where/order by/join 패턴에 맞춰 설계하고, 격리 수준은 재고·정산 불변식을 기준으로 선택한다.

## 적용 조건

- 조회 패턴에 맞는 인덱스를 설계하고 재고·쿠폰·정산 불변식에 맞는 격리 수준과 락 범위를 정한다.

## 적용하지 않는 조건

- 락 방식(낙관·비관·분산)의 선택과 재시도는 `concurrency-optimistic`·`concurrency-pessimistic`·`concurrency-distributed`가 다룬다.
- 스키마 변경 절차는 `spring-schema-migration`이 다룬다.

## 전제

- Repository 메서드의 where 조건·정렬·join 대상을 확인할 수 있다.
- 사용하는 DB의 기본 격리 수준을 알고 있다.

## 업무 맥락

이커머스의 주문, 결제, 정산 테이블은 쓰기량과 조회량이 모두 많다.
잘못된 인덱스는 배치 지연을 만들고, 격리 수준 오해는 중복 처리와 정산 누락을 만든다.

## Java Spring 구현 가이드

- Repository 메서드의 where 조건, 정렬, join 대상에 맞춰 복합 인덱스를 설계한다.
- cursor pagination의 sort key와 index 순서를 일치시킨다.
- 재고 차감, 쿠폰 발급, 정산 대상 확정에는 격리 수준과 락 범위를 명시한다.
- 실행 계획과 slow query를 운영 지표로 관측한다.
- Repeatable Read 이상의 격리 수준을 쓰면 직렬화 실패가 날 수 있으므로 트랜잭션 전체를 재시도하는 경로를 둔다.

## 피해야 할 패턴

- 인덱스 없이 상태 + 기간 조건으로 대형 주문 테이블을 스캔하지 않는다.
- 트랜잭션 격리 수준 기본값만 믿고 phantom read 가능성을 무시하지 않는다.
- 복합 인덱스 컬럼 순서를 조회 조건과 다르게 둔다.

## 검토 체크리스트

- [ ] 핵심 조회마다 실행 계획을 확인했는가?
- [ ] cursor 정렬과 복합 인덱스 순서가 맞는가?
- [ ] 동시 변경이 있는 업무의 격리 수준과 락 범위가 문서화됐는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### PostgreSQL 18 — Multicolumn Indexes

- source: https://www.postgresql.org/docs/18/indexes-multicolumn.html
- type: official-documentation
- sourceVersion: PostgreSQL 18
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 복합 인덱스는 선두(가장 왼쪽) 열 조건이 있을 때 가장 효율적이라는 규칙을 확인했다. 다른 DBMS의 옵티마이저 동작은 확인하지 않았다.

### PostgreSQL 18 — Transaction Isolation

- source: https://www.postgresql.org/docs/18/transaction-iso.html
- type: official-documentation
- sourceVersion: PostgreSQL 18
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 기본 격리 수준이 Read Committed이고, Repeatable Read를 쓰는 애플리케이션은 직렬화 실패에 대비해 트랜잭션을 재시도해야 한다는 점을 확인했다.

## 태그

- spring
- database
- index
- isolation
- lock
- slow-query
- cursor

## 검색 표현

- 인덱스 설계
- 격리 수준
- 슬로우 쿼리
- 커서 페이징
- isolation level
