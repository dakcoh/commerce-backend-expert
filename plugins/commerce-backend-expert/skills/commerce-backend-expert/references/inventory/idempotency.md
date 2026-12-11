# 멱등성 설계 (중복 요청 방어)

- id: idempotency
- domain: inventory
- category: idempotency
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 업무키 범위·영속 보관·같은 키의 다른 요청 거부를 AWS Builders' Library 범위와 대조했다. 본문에만 있던 다른 요청 거부, 처리 상태 구분, 복구 요청의 업무키 연결을 체크리스트에 추가했다. 실제 키 보존 기간과 이벤트 재전달 창은 미검증이다.
- jurisdiction: KR

## 요약

네트워크 재시도로 인한 재고 이중 차감을 idempotency key로 방어한다

## 적용 조건

- 재고 차감·복구 요청이 네트워크 재시도나 이벤트 재전달로 중복될 수 있다.

## 적용하지 않는 조건

- 결제·환불 요청의 업무키 설계는 `payment-idempotency`, 일반 POST API의 멱등성은 `spring-api-pagination-idempotent-post`가 다룬다.

## 전제

- 같은 논리적 재고 작업(주문 라인·작업 종류·시도 식별자 등)을 식별하는 업무키를 영속 저장할 수 있다.

## 구현 가이드

- 같은 논리적 재고 작업의 재전송에는 같은 idempotency key를 사용한다. 예: 주문 라인·작업 종류·시도 식별자를 구분하는 업무키
- 업무키 형식은 UUID·전역 순번이나 원 업무일자·순번의 복합키 등으로 선택할 수 있다. 상점·작업 종류·주문 라인 등 고유 범위를 정의하고 원래 값을 영속 보관한다. 자정이 지난 재시도에도 날짜·순번·UUID를 재발급해 같은 작업을 새 차감으로 만들지 않는다
- 이미 처리된 키면 저장된 결과를 그대로 반환
- 보존 기간은 재시도·이벤트 재전달·운영 재처리 창에 맞춘다. 캐시 TTL 만료 뒤에도 영속 업무키와 처리 이력으로 같은 효과의 중복 반영을 막는다
- 키와 요청 수량 등 payload를 연결해 같은 키의 다른 요청을 거부하고, 처리중·완료·확정 실패 상태를 구분한다

## 피해야 할 패턴

- 멱등성 없으면 네트워크 재시도 시 재고 이중 차감 발생

## 검토 체크리스트

- [ ] 재고 차감 API에 멱등성 키가 적용됐는가?
- [ ] 같은 키에 다른 수량·대상이 오면 거부하는가?
- [ ] 처리 중·완료·확정 실패 상태를 구분하고, 캐시 만료 뒤에도 영속 업무키로 중복 반영을 막는가?
- [ ] 복구(재고 반환) 요청도 원 차감의 업무키에 묶여 한 번만 반영되는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/inventory.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### AWS Builders' Library — Making retries safe with idempotent APIs

- source: https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 호출자가 제공한 고유 요청 식별자로 재시도를 식별하고, 같은 식별자에 다른 파라미터가 오면 다른 의도로 보고 안전하게 거부한다는 설계를 확인했다. 재고 수량 처리와 키 보존 기간은 이 문서가 정하지 않는다.

## 태그

- idempotency
- duplicate-request

## 검색 표현

- 재고 요청 멱등성
- 재고 이중 차감
- inventory idempotency
