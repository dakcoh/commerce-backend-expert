# 배포와 헬스체크: readiness 기준과 롤백 조건을 명확히 한다

- id: spring-deployment-health-rollout
- domain: spring-commerce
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

애플리케이션 기동 성공만 보지 말고 DB, Redis, 외부 설정, 배치 중복, 핵심 API readiness를 검증한다.

## 적용 조건

- Spring Boot 애플리케이션의 liveness·readiness 기준과 배포 후 롤백 조건을 정한다.

## 적용하지 않는 조건

- 고객 영향 SLO와 알림 설계는 `commerce-ops-slo-incident`, 스키마 변경 절차는 `spring-schema-migration`이 다룬다.

## 전제

- Actuator health에서 liveness와 readiness를 분리할 수 있다.
- 배포 전후 버전의 스키마 호환성을 확인할 수 있다.

## 업무 맥락

이커머스 배포는 주문과 결제 흐름을 건드릴 수 있다.
새 버전이 기동은 됐지만 DB 마이그레이션, 외부 API 설정, 캐시 연결이 틀리면 고객 주문이 바로 실패한다.

## Java Spring 구현 가이드

- Spring Boot Actuator health에 liveness와 readiness를 분리한다.
- liveness는 외부 시스템 점검에 의존하지 않는다. readiness에는 이 인스턴스가 트래픽을 받는 데 꼭 필요한 의존성(DB 연결, migration 완료, 핵심 설정 검증)만 넣는다. 인스턴스가 공유하는 외부 시스템이나 대체 경로가 있는 부가 기능을 넣으면 장애가 전체 인스턴스로 번질 수 있다.
- blue-green 또는 rolling 배포 시 이전 버전과 새 버전의 스키마 호환성을 확인한다.
- 배포 후 주문 생성, 결제 웹훅, 재고 예약 같은 smoke test를 자동화한다.

## 피해야 할 패턴

- 프로세스 기동만으로 트래픽을 받게 하지 않는다.
- 스키마 변경과 애플리케이션 변경을 호환성 없이 동시에 적용하지 않는다.
- 배포 후 핵심 도메인 지표 악화를 롤백 조건에 포함하지 않는다.

## 검토 체크리스트

- [ ] liveness와 readiness가 분리되어 있는가?
- [ ] 배포 전후 스키마 호환성과 smoke test가 있는가?
- [ ] 주문 실패율, 결제 불명확 수 같은 롤백 지표가 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Spring Boot — Actuator Endpoints: Kubernetes Probes

- source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- type: official-documentation
- sourceVersion: Spring Boot 4.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: liveness probe는 외부 시스템 점검에 의존하지 말아야 하고, readiness probe에 외부 시스템을 넣는 판단은 신중해야 한다는 권고를 확인했다. 배포 전략과 스키마 호환성은 이 문서가 다루지 않는다.

## 태그

- spring
- deployment
- actuator
- readiness
- health-check
- rollback
- smoke-test

## 검색 표현

- 무중단 배포
- 헬스체크
- readiness probe
- 롤백 기준
- 카나리 배포
