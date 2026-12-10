# Redis 캐시: 원장과 가속 계층의 역할을 구분한다

- id: spring-commerce-cache-boundary
- domain: spring-commerce
- category: cache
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

Redis를 빠른 조회와 접수 제어에 사용하되 주문·결제·정산의 최종 원장으로 취급하지 않는다.

## 적용 조건

- Redis 캐시를 조회 가속이나 접수 제어에 사용한다.

## 적용하지 않는 조건

- 선착순 쿠폰 발급의 원자적 처리는 `coupon-issuance`, 분산 락은 `concurrency-distributed`가 다룬다.

## 전제

- 캐시한 조회의 허용 stale time을 정할 수 있다.
- 캐시와 DB 원장의 불일치를 보정하는 작업을 둘 수 있다.

## 업무 맥락

상품 조회와 선착순 이벤트는 Redis의 도움을 받을 수 있다.
하지만 캐시 만료, 장애, 데이터 유실을 전제로 DB 원장과 복구 경로가 필요하다.

## Java Spring 구현 가이드

- @Cacheable은 변경 빈도와 허용 가능한 stale time이 명확한 조회에만 적용한다.
- 캐시 키에 도메인, 버전, 식별자를 포함한다.
- 재고와 쿠폰 접수에 Redis를 사용하면 DB 원장과 불일치 보정 작업을 준비한다.
- 장애 시 fail-open과 fail-closed 정책을 기능별로 결정한다.

## 피해야 할 패턴

- 결제 성공 여부와 정산 결과를 Redis에만 저장하지 않는다.
- 캐시 무효화 정책 없이 상품 가격을 장시간 캐시하지 않는다.
- Redis 장애 시 무제한 DB fallback으로 장애를 증폭시키지 않는다.

## 검토 체크리스트

- [ ] DB 원장과 Redis 역할이 분리됐는가?
- [ ] TTL과 캐시 무효화 정책이 있는가?
- [ ] Redis 장애 시 기능별 정책과 보정 작업이 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Redis — Persistence

- source: https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
- type: official-documentation
- sourceVersion: redis.io latest
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: RDB 스냅샷은 비정상 종료 시 최근 몇 분의 데이터를, AOF(fsync everysec)는 약 1초의 쓰기를 잃을 수 있다는 설명을 확인했다. Redis를 최종 원장으로 쓰지 않는 근거다. 관리형 Redis의 보장 수준은 확인하지 않았다.

## 태그

- spring
- redis
- cache
- ttl
- fail-open
- fail-closed
- reconciliation

## 검색 표현

- 캐시 원장
- cache as source of truth
- redis cache boundary
