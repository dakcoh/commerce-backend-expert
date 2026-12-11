# 쿠폰·프로모션 구현 체크리스트

- id: coupon-ai-pitfalls-checklist
- domain: coupon
- category: checklist
- severity: info
- status: active
- reviewLevel: unreviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: not-recorded
- lastReviewedAt: not-recorded
- changeNote: not-recorded
- jurisdiction: KR

## 요약

쿠폰/프로모션 구현 완료 후 반드시 점검할 체크리스트

## 적용 조건

- 쿠폰 발급·검증·할인 계산 구현을 마친 뒤 완료 전에 누락을 점검한다.

## 적용하지 않는 조건

- 체크 항목은 근거 규칙을 대체하지 않는다. 항목의 조건과 예외는 `coupon-issuance`·`coupon-validation`·`coupon-discount-calculation`·`promotion-rules`에서 확인한다.
- 체크리스트 통과는 실제 DB·PG·사업 정책을 검증한 결과가 아니다.

## 전제

- 점검할 코드와 테스트, 선택한 발급 모델(DB-only 또는 Redis+DB 등)을 확인할 수 있다.

## 검토 체크리스트

- [ ] 선택한 발급 모델에서 총 수량·사용자 한도·중복 발급을 원자적으로 제어하는가?
- [ ] Redis+DB 모델이라면 영속 attempt와 대사·멱등 복구 경로가 있는가?
- [ ] Lua를 사용하면 오류 전 쓰기의 자동 롤백을 가정하지 않고 사전 검증·부분 반영 대사를 하는가?
- [ ] 쿠폰 유효 기간을 서버 시간 기준으로 검증하는가?
- [ ] 쿠폰 적용 대상 조건(카테고리/상품/최소금액)을 검증하는가?
- [ ] 쿠폰 중복 사용 방지 (상태 USED 확인)가 있는가?
- [ ] 쿠폰 상태 업데이트 시 동시성 제어(낙관락/CAS)가 있는가?
- [ ] 정률 할인의 최대 할인 금액 캡(cap)이 처리됐는가?
- [ ] 복수 쿠폰 적용 순서와 정책 버전을 주문 시점에 저장하는가?
- [ ] 선착순 쿠폰 발급 시 오버이슈 방지 로직이 있는가?
- [ ] 발급 자격·회차·사용자 한도에 맞춘 업무키 제약과 원자적 수량 검증이 있는가?
- [ ] 부분 취소 시 배부 스냅샷과 혜택 유지·회수 정책으로 할인액을 재현하는가?
- [ ] 프로모션 중복 적용 시 최대 할인 한도가 설정됐는가?
- [ ] 주문 생성 시점에 쿠폰을 다시 검증하는가?
- [ ] 할인액이 할인 대상 금액을 넘지 않고 원 단위 처리 규칙이 고정됐는가?

## 출처

### 프로젝트 관리 지식 — v0.2.2 이관 출처

- source: https://github.com/dakcoh/commerce-backend-expert/blob/v0.2.2/src/main/resources/knowledge/coupon.yml
- type: project-guidance
- sourceVersion: v0.2.2
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 프로젝트가 관리하는 일반 설계 지침이다. 독립적인 외부 근거로 간주하지 말고, 고위험 결정은 최신 공식 자료로 확인한다.

### Redis — Transaction Rollbacks

- source: https://redis.io/blog/you-dont-need-transaction-rollbacks-in-redis/
- type: official-documentation
- sourceVersion: 2020-05-04 기술 설명; Redis 7.0.15 격리 실행 대조
- publishedAt: 2020-05-04
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: 스크립트 원자성과 오류 복구를 구분하는 참고다. DECR 뒤 WRONGTYPE의 쓰기 잔존은 격리 사례로 확인했으며 모든 장애·클러스터 복구를 입증하지 않는다.

### PostgreSQL — Constraints

- source: https://www.postgresql.org/docs/18/ddl-constraints.html
- type: official-documentation
- sourceVersion: 18
- publishedAt: not-recorded
- reviewedAt: 2026-10-24
- accessedAt: 2026-10-24
- note: UNIQUE·CHECK 등 DB 제약의 기술적 범위만 참고한다. 업무키 설계·회계 정책이나 운영 DB 검증은 별도다.

### 부가가치세법 시행령 제61조

- source: https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=283641&efYd=20260227
- type: official-documentation
- sourceVersion: 대통령령 제36133호; 시행 2026-02-27
- publishedAt: 2026-02-27
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 마일리지·포인트로 대금 일부를 결제받으면 자기적립마일리지등은 공급가액에서 빠지고, 그 외 마일리지등은 보전받은 금액 등 조건에 따라 달리 계산한다(제2항제9호·제10호)는 원문을 확인했다. 쿠폰과 포인트를 함께 쓸 때 결제 수단별 금액을 구분해 저장해야 하는 근거다. 개별 포인트 제도의 세무 분류는 확인하지 않았다.

## 태그

- checklist
- coupon
- promotion
- pitfalls
- review

## 검색 표현

- 쿠폰 체크리스트
- 쿠폰 점검표
- coupon checklist
