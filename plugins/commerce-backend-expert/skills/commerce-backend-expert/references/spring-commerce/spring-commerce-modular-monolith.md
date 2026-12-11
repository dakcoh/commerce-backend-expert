# Spring 이커머스 시작 구조: 모듈형 모놀리스

- id: spring-commerce-modular-monolith
- domain: spring-commerce
- category: architecture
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

초기부터 MSA로 쪼개지 말고 도메인 경계를 코드 모듈로 분리한 Spring Boot 애플리케이션으로 시작한다.

## 적용 조건

- 초기 Spring 이커머스 애플리케이션의 도메인 모듈 경계를 정한다.

## 적용하지 않는 조건

- 트래픽·조직 이유로 서비스를 실제로 분리하는 시점과 기준은 이 규칙이 정하지 않는다.
- 서비스 사이의 분산 트랜잭션 보상은 `saga-pattern`이 다룬다.

## 전제

- 도메인 패키지(catalog·order·inventory·payment·promotion·fulfillment·settlement)로 코드를 나눌 수 있다.
- 모듈 사이의 호출을 공개 application service로 제한할 수 있다.

## 업무 맥락

이커머스는 상품, 주문, 재고, 결제, 프로모션, 배송, 정산이 서로 연결된다.
초기 단계에서 서비스까지 물리적으로 분리하면 장애 추적, 배포, 데이터 정합성 관리 비용이 빠르게 커진다.

## Java Spring 구현 가이드

- catalog, order, inventory, payment, promotion, fulfillment, settlement 패키지를 도메인 기준으로 분리한다.
- 도메인 간 호출은 공개 application service를 통해 수행하고 다른 모듈의 Repository를 직접 사용하지 않는다.
- 트랜잭션 경계는 application service에 두고 Controller는 입력 검증과 응답 변환만 담당한다.
- 외부 연동은 adapter 패키지로 격리한다.
- 모듈 경계는 Spring Modulith의 ApplicationModules.verify() 같은 테스트로 모듈 간 순환 의존과 다른 모듈 내부 패키지 참조를 검증한다.

## 피해야 할 패턴

- Controller에서 여러 Repository를 직접 호출하지 않는다.
- 처음부터 모든 도메인을 독립 MSA로 분리하지 않는다.
- common 패키지에 도메인 로직을 무분별하게 모으지 않는다.

## 검토 체크리스트

- [ ] 도메인별 패키지 경계가 있는가?
- [ ] 다른 모듈의 Repository를 직접 참조하지 않는가?
- [ ] 외부 PG, 택배, 채널 API가 adapter로 격리됐는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Spring Modulith — Verifying Application Module Structure

- source: https://docs.spring.io/spring-modulith/reference/verification.html
- type: official-documentation
- sourceVersion: Spring Modulith 2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: verify()가 모듈 수준 순환 의존 금지와 API 패키지만 참조하는 규칙을 검사한다는 점을 확인했다. MSA 분리 시점은 이 문서가 다루지 않는다.

## 태그

- spring
- architecture
- modular-monolith
- package
- adapter

## 검색 표현

- 모듈형 모놀리스
- 패키지 구조
- MSA 전환
- 도메인 모듈 분리
- modular monolith
