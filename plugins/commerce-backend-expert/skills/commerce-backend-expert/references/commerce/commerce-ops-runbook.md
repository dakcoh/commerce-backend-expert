# 운영 런북: 조회로 범위를 확정한 뒤 원장 거래로 보정한다

- id: commerce-ops-runbook
- domain: commerce
- category: operations
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. 탐지 쿼리를 PostgreSQL 예시 스키마에서 실행해 본 기록과 대조하고, 미확정 건의 외부 확인 후 보정·업무키 명령·묶음 보정·승인 분리 원칙이 결제·재고·정산 규칙과 일치하는지 확인했다. 수정 사항은 없다. 실제 운영 스키마·권한·PG 대사 자료 형식은 미검증이다.
- jurisdiction: KR

## 요약

결제 미확정 적체, 결제·주문 불일치, 환불 불일치, 정산 대사 차이, 재고 예약 누수는 읽기 전용 조회로 대상과 금액을 먼저 확정한다. 보정은 외부 결과를 확인한 건만, 원래 업무키를 쓰는 원장 거래로 나눠 실행한다. 조회 결과만 보고 상태를 일괄 UPDATE하지 않는다.

## 적용 조건

- 주문·결제·환불·재고·정산 데이터의 불일치를 운영 중에 탐지하고 보정하는 절차와 확인 쿼리를 만든다.
- 장애 알림을 받은 운영자나 개발자가 영향 범위를 산정하고 보정 순서를 정한다.

## 적용하지 않는 조건

- 고객 영향 지표와 알림 임계값 설계는 `commerce-ops-slo-incident`, 중복·지연·순서 역전을 견디는 설계는 `commerce-operational-integrity`가 다룬다.
- PG별 조회·취소 API의 필드와 오류 코드는 `network-cancellation`, `payment-kakaopay-online` 등 결제 규칙을 따른다.
- 이 규칙의 SQL은 예시 스키마 기준이다. 실제 테이블·상태값·인덱스에 맞춘 쿼리와 실행 권한은 각 서비스가 정한다.

## 전제

- 결제 시도·환불·재고 예약·정산 대상이 상태와 상태 변경 시각을 가진 테이블로 저장되어 있다.
- 운영 조회는 읽기 전용 계정이나 복제본에서 실행할 수 있고, 보정은 감사 로그를 남기는 애플리케이션 경로로 실행할 수 있다.
- PG 거래 조회 API 또는 PG가 제공하는 일별 대사 자료로 외부 결과를 확인할 수 있다.

## 업무 맥락

운영 장애의 상당수는 서버 오류가 아니라 조용한 불일치다. 승인 응답 유실로 미확정 결제가 쌓이거나, 결제는 성공했는데 주문이 결제 대기에 머물거나, 만료된 재고 예약이 풀리지 않는다. 급하게 상태를 직접 고치면 이중 환불, 재고 이중 복원, 정산 누락처럼 더 큰 손실로 번진다. 그래서 탐지 → 범위 확정 → 외부 확인 → 보정 → 재확인 순서를 고정하고 각 단계에 쿼리와 기록을 둔다.

## 반드시 지켜야 할 원칙

- 보정 전에 읽기 전용 쿼리로 대상 건수, 금액 합계, 가장 오래된 건의 시각을 확정하고 그 결과를 장애 기록에 남긴다.
- 미확정 결제·환불은 PG 조회나 대사 자료로 결과를 확인한 건만 성공·실패로 확정한다. 경과 시간만으로 실패 처리하거나 재고·쿠폰을 풀지 않는다.
- 보정은 DB 직접 UPDATE가 아니라 원래 업무키를 쓰는 애플리케이션 명령이나 원장 거래로 실행한다. 같은 보정을 다시 실행해도 결과가 한 번만 반영되어야 한다.
- 대량 보정은 작은 묶음으로 나누고, 묶음마다 대상 건수·금액이 실행 전 조회와 맞는지 확인한 뒤 다음 묶음으로 넘어간다.
- 고객 돈이 움직이는 보정(재청구, 환불, 지급)은 실행자와 승인자를 분리하고 감사 로그에 근거 자료를 연결한다.

## 권장 흐름

- 탐지: 지표나 대사 배치가 불일치를 알리면 해당 유형의 탐지 쿼리를 실행해 건수·금액·최고령 건을 기록한다.
- 차단: 원인이 계속 새 불일치를 만들면 배포 롤백, 기능 플래그, 배치 중지로 유입을 먼저 막는다.
- 확인: 대상 건마다 PG 조회·대사 자료·이벤트 로그로 외부 결과를 확인하고, 확정·미확정·내부 오류로 분류한다.
- 보정: 확정된 건만 업무키 기반 명령으로 처리한다. 미확정 건은 다음 확인 주기로 남긴다.
- 재확인: 같은 탐지 쿼리를 다시 실행해 건수가 줄었는지, 다른 불일치(예: 환불 초과)가 새로 생기지 않았는지 확인한다.
- 기록: 원인, 영향 범위(건수·금액·고객 수), 보정 내역, 남은 미확정 건, 재발 방지 항목을 남긴다.

## 기술 구현 참고

- 아래 쿼리는 PostgreSQL 기준 예시다. 테이블은 payment_attempt(id, order_id, pg, status, amount, requested_at, approved_at, external_tid), orders(id, status), refund(payment_attempt_id, status, amount, requested_at), stock(sku_id, on_hand, reserved), stock_reservation(sku_id, quantity, status, expires_at), settlement_external(external_tid, amount, target_date)로 가정한다.
- 미확정 결제 적체: 일정 시간 이상 UNKNOWN에 머문 시도를 PG별로 집계한다. 결과가 늘어나면 PG 장애나 조회 배치 정지를 의심한다.
  ```sql
  SELECT pg, count(*) AS cnt, sum(amount) AS amount, min(requested_at) AS oldest
  FROM payment_attempt
  WHERE status = 'UNKNOWN' AND requested_at < now() - interval '10 minutes'
  GROUP BY pg ORDER BY oldest;
  ```
- 결제 성공·주문 미반영: 결제는 승인됐는데 주문이 결제 대기에 머문 건이다. 이벤트 소비 지연이나 후처리 실패를 의심한다.
  ```sql
  SELECT o.id, p.external_tid, p.amount, p.approved_at
  FROM payment_attempt p JOIN orders o ON o.id = p.order_id
  WHERE p.status = 'APPROVED' AND o.status = 'PAYMENT_PENDING'
    AND p.approved_at < now() - interval '5 minutes';
  ```
- 환불 한도 초과·미확정: 결제별로 성공·처리 중·미확정 환불의 합이 결제 금액을 넘는 건과, 오래된 미확정 환불을 찾는다.
  ```sql
  SELECT p.id, p.amount,
         sum(r.amount) FILTER (WHERE r.status IN ('SUCCEEDED','PROCESSING','UNKNOWN')) AS held,
         count(*) FILTER (WHERE r.status = 'UNKNOWN') AS unknown_cnt
  FROM payment_attempt p JOIN refund r ON r.payment_attempt_id = p.id
  GROUP BY p.id, p.amount
  HAVING sum(r.amount) FILTER (WHERE r.status IN ('SUCCEEDED','PROCESSING','UNKNOWN')) > p.amount
      OR count(*) FILTER (WHERE r.status = 'UNKNOWN') > 0;
  ```
- 정산 대사 차이: 내부 승인 거래와 PG 대사 자료를 외부 거래 ID로 맞대어 내부에만 있음, 외부에만 있음, 금액 다름으로 나눈다. 양쪽을 같은 대사 기준일로 잘라야 날짜 경계의 거래가 차이로 잡히지 않는다. 세 유형은 원인과 보정이 다르므로 합쳐서 보지 않는다.
  ```sql
  SELECT coalesce(i.external_tid, e.external_tid) AS tid, i.amount AS internal_amount, e.amount AS external_amount,
         CASE WHEN e.external_tid IS NULL THEN 'INTERNAL_ONLY'
              WHEN i.external_tid IS NULL THEN 'EXTERNAL_ONLY'
              ELSE 'AMOUNT_MISMATCH' END AS diff_type
  FROM (SELECT external_tid, amount FROM payment_attempt WHERE status = 'APPROVED' AND approved_at >= :day_start AND approved_at < :day_end) i
  FULL OUTER JOIN (SELECT external_tid, amount FROM settlement_external WHERE target_date = :target_date) e
    ON e.external_tid = i.external_tid
  WHERE i.external_tid IS NULL OR e.external_tid IS NULL OR i.amount <> e.amount;
  ```
- 재고 예약 누수와 음수 재고: 만료됐는데 해제되지 않은 예약과, 예약 합계와 재고의 reserved 값이 어긋난 SKU를 찾는다.
  ```sql
  SELECT s.sku_id, s.on_hand, s.reserved,
         coalesce(sum(r.quantity) FILTER (WHERE r.status = 'RESERVED'), 0) AS reserved_by_rows,
         count(*) FILTER (WHERE r.status = 'RESERVED' AND r.expires_at < now()) AS expired_unreleased
  FROM stock s LEFT JOIN stock_reservation r ON r.sku_id = s.sku_id
  GROUP BY s.sku_id, s.on_hand, s.reserved
  HAVING s.on_hand - s.reserved < 0
      OR s.reserved <> coalesce(sum(r.quantity) FILTER (WHERE r.status = 'RESERVED'), 0)
      OR count(*) FILTER (WHERE r.status = 'RESERVED' AND r.expires_at < now()) > 0;
  ```
  만료 예약이라도 연결된 결제가 미확정이면 해제하지 않고 결제 확인을 먼저 한다.
- 오래 열린 트랜잭션과 락 대기: 재고·결제 갱신이 멈추면 pg_stat_activity에서 idle in transaction 상태로 오래 남은 세션과 대기 중인 세션을 확인한다. 세션을 끊기 전에 그 세션이 어떤 업무를 처리 중이었는지 애플리케이션 로그로 확인한다.
  ```sql
  SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age, left(query, 120) AS query
  FROM pg_stat_activity
  WHERE xact_start IS NOT NULL AND (state = 'idle in transaction' OR wait_event_type = 'Lock')
  ORDER BY xact_start;
  ```
- 탐지 쿼리는 지표로도 내보낸다. 건수와 최고령 건의 나이를 함께 보면 적체가 늘고 있는지 줄고 있는지 판단할 수 있다.
- 보정 명령은 대상 ID 목록과 실행 전 조회 결과(건수·금액)를 입력으로 받아, 실행 시점에 다시 조건을 확인한 건만 처리하고 처리·건너뜀·실패 건수를 돌려준다.

## 실패 시나리오

- 승인 응답 유실로 쌓인 UNKNOWN 결제를 시간 기준으로 일괄 실패 처리하고 재고를 풀어, 실제로 승인된 주문의 재고가 다시 판매된다.
- 정산 차이를 합계 금액만 보고 조정해 외부에만 있는 거래와 금액이 다른 거래가 서로 상쇄되어 숨는다.
- 운영자가 환불 상태를 DB에서 직접 SUCCEEDED로 바꿔 PG 환불 없이 고객에게 환불 완료를 안내한다.
- 만료 예약 해제 스크립트를 두 번 실행해 재고가 두 번 복원된다.
- 오래 열린 트랜잭션을 원인 확인 없이 종료해 진행 중이던 결제 후처리가 롤백되고 기록이 남지 않는다.

## 검토 체크리스트

- [ ] 불일치 유형마다 읽기 전용 탐지 쿼리와 건수·금액·최고령 건 기록이 있는가?
- [ ] 미확정 결제·환불을 외부 결과 확인 없이 성공·실패로 바꾸지 않는가?
- [ ] 보정이 업무키 기반 명령이나 원장 거래로 실행되고, 재실행해도 한 번만 반영되는가?
- [ ] 정산 차이를 내부에만 있음·외부에만 있음·금액 다름으로 나눠 처리하는가?
- [ ] 만료 예약 해제가 연결된 결제의 미확정 여부를 확인하는가?
- [ ] 대량 보정을 묶음으로 나누고 묶음마다 조회 결과와 대조하는가?
- [ ] 돈이 움직이는 보정에 실행자·승인자 분리와 감사 기록이 있는가?

## 관련 규칙

- [commerce-ops-slo-incident](../commerce/commerce-ops-slo-incident.md)
- [commerce-operational-integrity](../commerce/commerce-operational-integrity.md)
- [network-cancellation](../payment/network-cancellation.md)
- [partial-refund](../payment/partial-refund.md)
- [stock-reservation](../inventory/stock-reservation.md)
- [settlement-integrity](../settlement/settlement-integrity.md)

## 출처

### PostgreSQL — The Cumulative Statistics System (pg_stat_activity)

- source: https://www.postgresql.org/docs/current/monitoring-stats.html
- type: official-documentation
- sourceVersion: PostgreSQL 18
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: pg_stat_activity의 state 값(idle in transaction은 트랜잭션 안에서 쿼리를 실행하지 않는 상태), xact_start(현재 트랜잭션 시작 시각, 없으면 null), wait_event_type·wait_event(대기 중인 이벤트) 설명을 확인했다. 나머지 탐지 쿼리는 표준 SQL 집계와 예시 스키마에 따른 프로젝트 지침이다. 이 규칙의 예시 쿼리는 2026-12-10에 PostgreSQL 16.15에서 합성 데이터로 실행해 문법과 분류 결과(미확정 적체, 주문 미반영, 환불 초과, 정산 차이 3유형과 기준일 밖 거래 제외, 예약 누수)를 확인했다.

## 태그

- operations
- runbook
- reconciliation
- incident
- sql

## 검색 표현

- 운영 런북
- 장애 대응 쿼리
- 대사 쿼리
- 미확정 결제 적체
- 재고 예약 누수
- 정산 대사 차이
- 데이터 보정
