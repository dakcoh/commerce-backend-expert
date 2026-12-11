# JPA 영속성: 엔티티와 조회 모델을 분리한다

- id: spring-commerce-jpa-consistency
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

주문 원장 엔티티를 API 응답에 직접 노출하지 말고, 쓰기 모델과 조회 DTO를 분리한다.

## 적용 조건

- JPA 엔티티로 주문 원장을 저장하고 조회 API를 만든다.

## 적용하지 않는 조건

- 트랜잭션 경계와 외부 호출 분리는 `spring-commerce-transaction-boundary`, 인덱스와 격리 수준은 `spring-database-index-isolation`, 스키마 변경은 `spring-schema-migration`이 다룬다.

## 전제

- 쓰기 모델(Entity)과 조회 모델(DTO 또는 projection)을 분리할 수 있다.
- 주문 라인에 가격과 상품 정보를 스냅샷으로 저장할 수 있다.

## 업무 맥락

주문과 상품은 연관관계가 많고 데이터가 빠르게 늘어난다.
엔티티 그래프를 그대로 직렬화하면 N+1, 순환 참조, 과도한 조회가 발생하기 쉽다.

## Java Spring 구현 가이드

- JPA Entity는 내부 쓰기 모델로 사용하고 API 응답은 DTO 또는 projection으로 반환한다.
- 목록 조회는 fetch join 남용보다 projection, batch fetch, 별도 조회 모델을 선택한다.
- 주문 라인 가격과 상품 정보는 현재 Product Entity 참조만 믿지 말고 스냅샷으로 저장한다.
- 대량 배치는 offset보다 cursor 기반 페이징을 우선한다.
- Spring Boot는 기본으로 Open EntityManager in View를 켜서 웹 응답 단계까지 지연 로딩을 허용한다. API 서버는 spring.jpa.open-in-view=false로 끄고 필요한 데이터를 서비스 계층에서 조회한다.

## 피해야 할 패턴

- Entity를 Controller 응답으로 직접 반환하지 않는다.
- @ManyToOne·@OneToOne을 기본값(EAGER)으로 두지 않는다. LAZY를 명시하되 LAZY는 구현체에 대한 힌트이므로 실제 조회 SQL을 테스트로 확인한다.
- 대량 데이터를 findAll()로 메모리에 올리지 않는다.

## 검토 체크리스트

- [ ] API DTO와 JPA Entity가 분리됐는가?
- [ ] 목록 조회의 N+1을 검증했는가?
- [ ] 대량 배치가 cursor 기반으로 동작하는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Jakarta Persistence 3.2 Specification — Fetch 기본값

- source: https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2.html
- type: official-documentation
- sourceVersion: Jakarta Persistence 3.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: @ManyToOne·@OneToOne의 fetch 기본값이 EAGER이고, EAGER는 구현체에 대한 요구사항이지만 LAZY는 힌트라서 구현체가 즉시 조회할 수도 있다는 명세를 확인했다. DTO 분리 설계는 이 명세가 다루지 않는다.

### Spring Boot — SQL Databases: Open EntityManager in View

- source: https://docs.spring.io/spring-boot/reference/data/sql.html
- type: official-documentation
- sourceVersion: Spring Boot 4.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 웹 애플리케이션에서 OpenEntityManagerInViewInterceptor를 기본 등록하고, 원하지 않으면 spring.jpa.open-in-view를 false로 설정하라는 설명을 확인했다.

## 태그

- spring
- jpa
- entity
- dto
- projection
- n-plus-one
- cursor

## 검색 표현

- N+1
- JPA 엔티티 노출
- 지연 로딩
- 프로젝션 조회
- fetch join
