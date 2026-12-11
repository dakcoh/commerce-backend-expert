# 설정과 Secret: 환경별 설정과 민감 값을 코드에서 분리한다

- id: spring-configuration-secrets
- domain: spring-commerce
- category: configuration
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 설정 바인딩·검증, 프로필 분리, Secret 주입과 마스킹을 Spring Boot 외부 설정 문서와 대조했다. Actuator 노출 범위·값 마스킹 기본값과 노출된 Secret의 폐기·재발급을 지침·체크리스트·출처로 추가했다. 실제 secret manager와 교체 절차는 미검증이다.
- jurisdiction: KR

## 요약

PG 키, JWT secret, 외부 API endpoint, feature flag는 환경별 설정으로 관리하고 소스 코드와 로그에 노출하지 않는다.

## 적용 조건

- PG 키·JWT secret·외부 endpoint·feature flag를 환경별 설정으로 관리한다.

## 적용하지 않는 조건

- 개인정보와 결제 민감 정보의 저장·마스킹 기준은 `commerce-security-privacy`, 인가 규칙은 `spring-security-authz`가 다룬다.

## 전제

- 환경 변수·vault·secret manager 중 하나로 Secret을 주입할 수 있다.
- dev·local·staging·prod 프로필을 분리할 수 있다.

## 업무 맥락

이커머스는 PG, 택배사, 알림, 검색, 외부 채널처럼 많은 외부 시스템과 연결된다.
운영과 개발 설정이 섞이면 실제 결제 호출, 잘못된 웹훅 검증, 개인정보 유출 같은 사고가 발생할 수 있다.

## Java Spring 구현 가이드

- @ConfigurationProperties로 설정을 타입 안전하게 바인딩하고 검증한다.
- dev, local, staging, prod profile을 분리하고 기본값이 운영 사고를 만들지 않게 한다.
- Secret은 환경 변수, vault, secret manager로 주입한다. 환경 변수는 비밀값 보관에 한계가 있으므로 마운트된 Secret(Spring Boot configtree)이나 secret manager를 우선 검토한다.
- 설정 값 출력 로그에서 key, token, secret, password를 마스킹한다.
- @ConfigurationProperties 클래스에 @Validated와 Bean Validation 제약을 붙여 잘못된 설정으로 기동하지 않게 한다.
- Actuator는 기본적으로 HTTP에 health만 노출하고 `/env`·`/configprops` 값을 마스킹한다. `management.endpoints.web.exposure.include`를 넓히거나 `show-values`를 `never` 밖으로 바꿀 때는 인증·네트워크 경계를 함께 둔다. heapdump에는 메모리의 비밀값이 담길 수 있다.
- Secret이 저장소·로그·티켓에 노출되면 커밋 삭제나 로그 정리로 끝내지 않고 발급처에서 폐기·재발급한다. 교체 중 이전 값과 새 값이 공존하는 기간과 웹훅 서명 키처럼 상대방과 맞춰야 하는 값을 미리 정한다.

## 피해야 할 패턴

- PG secret이나 JWT secret을 application.yml에 평문 커밋하지 않는다.
- 운영 profile 기본값을 local endpoint로 두지 않는다.
- 외부 API 키를 예외 메시지나 디버그 로그에 출력하지 않는다.

## 검토 체크리스트

- [ ] 외부 연동 설정이 @ConfigurationProperties로 검증되는가?
- [ ] 운영 Secret이 소스 코드에 없고 로그에서 마스킹되는가?
- [ ] 환경별 profile과 feature flag 기본값이 안전한가?
- [ ] Actuator 노출 범위를 넓혔다면 인증·네트워크 경계가 있고, env·configprops 값이 마스킹되는가?
- [ ] 노출된 Secret을 폐기·재발급하는 절차가 있는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/spring-commerce.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Spring Boot — Externalized Configuration

- source: https://docs.spring.io/spring-boot/reference/features/external-config.html
- type: official-documentation
- sourceVersion: Spring Boot 4.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: PropertySource 우선순위, 환경 변수로 비밀값을 보관할 때의 한계와 configtree로 Kubernetes·Docker Secret을 읽는 방법, @Validated를 통한 @ConfigurationProperties 검증을 확인했다. 로그 마스킹과 프로필 분리 정책은 이 문서가 정하지 않는다.

### Spring Boot — Actuator Endpoints

- source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-11
- note: 기본적으로 HTTP와 JMX에는 health 엔드포인트만 노출되고, `/env`·`/configprops`·`/quartz` 값은 `show-values`가 `never`가 아니면서 SanitizingFunction이 없을 때만 마스킹 없이 보이며, 노출 범위를 넓히기 전에 민감 정보 여부와 방화벽·Spring Security 보호를 확인하라는 안내를 확인했다. Secret 폐기·재발급 절차는 이 문서가 다루지 않는다.

## 태그

- spring
- configuration
- profile
- secret
- vault
- properties
- masking

## 검색 표현

- 비밀키 관리
- 환경 변수 설정
- API 키 노출
- 설정 분리
- secret management
