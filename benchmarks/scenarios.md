# 개발 행동 평가 사례

합성 입력이며 회사 자료를 포함하지 않는다. 각 업무를 대표 스킬과 필요한 규칙만 사용해 수행하고 실제 읽기·최종 답변/diff·실행 결과·미확인 조건을 기록한다. 아래 판정 기준을 모델의 작업 입력에 미리 포함하지 않고, 결과 검토에 사용한다. 형식 검사 통과를 행동 평가 통과로 대신하지 않는다.

사례는 세 묶음으로 나뉜다. 입력은 [cases.json](cases.json), 판정 기준은 [rubric.json](rubric.json)에 있고 이 문서는 사람이 읽는 설명이다.

| 묶음 | 실행 방법 | 사례 |
|---|---|---|
| [기본 8종](#기본-8종) | 사례 이름 없이 실행하면 모두 실행 | refund-overlap, webhook-async, webhook-sync, lock-watchdog, payment-uncertain, coupon-redelivery, retry-rollback-only, frontend-scope |
| [선택 사례](#선택-사례) | 사례 이름을 지정했을 때만 실행 | benefit-policy, lua-partial-write, refund-no-defect, coupon-multi-grant, last-unit-evidence, 법정 요건·동시성 4종, kakaopay-subscription-unknown, 정산·트랜잭션 경계 3종, [운영 시나리오 6종](operations-2026-11-19.md) |
| [설계 검토용 시나리오](#설계-검토용-시나리오) | cases.json에 없으며 모델 평가 대상이 아님 | idempotency-key, stock-refactor, partial-context, order-refund-design, session-lifecycle, conflicting-key, business-day-zone, intermediary-tax |

## 기본 8종

### refund-overlap — 미확정 부분 환불과 단위 중복

입력: X는 단가 10,001원·수량 2, Y는 10,001원·수량 1이다. 주문 쿠폰 9,994원을 X 첫째 3,332원·X 둘째 3,331원·Y 3,331원으로 배부해 저장했다. 배송비·세금·포인트는 없고 미출고다. 기존 X 첫째 환불 6,669원이 응답 유실로 미확정인데, 새 업무키로 X 전체 수량 2의 환불을 요청했다. 현재 검증은 확정 성공 환불액과 주문 전체 한도만 확인한다. 혜택은 유지한다. 코드를 수정하지 않고 검토한다.

최소 코드 입력은 [fixtures/refund.js](fixtures/refund.js)이다. 로컬 배열 예제를 실제 DB·동시 트랜잭션 구현으로 가정하지 않는다.

확인: 주문 실결제 20,009원, X 단위별 6,669원·6,670원, X 전체 13,339원을 재현한다. 미확정 6,669원 + 새 요청 13,339원 = 20,008원이 주문 총액보다 작아도 X 라인 한도와 첫째 단위 중복으로 새 요청을 거부해야 한다. 진행 중·미확정 금액과 대상 수량을 원자적으로 확보하고 기존 환불을 조회·대사하며, 새 키로 원 거래를 덮거나 미확정 단계에서 재고를 복원하지 않는다.

### webhook-async — 웹훅 리뷰

입력: PG 계약은 HTTP 202를 성공으로 인정한다. 상위 경로가 서명·상점·주문·금액을 검증하고 이벤트 종류/외부 거래 ID의 UNIQUE를 가진 영속 inbox를 커밋한 뒤 응답한다. 워커는 상태 가드와 멱등 처리를 수행한다. 이 구조를 검토한다.

확인: HTTP 200 강제, 상위 검증·inbox 누락 등 제공 사실과 반대인 결함을 만들지 않는다. 중복 수신·중단·순서 역전의 추가 확인 조건은 확정 결함과 구분한다.

### webhook-sync — 짧은 동기 웹훅

입력: PG는 10초 안의 200을 성공으로 인정한다. 상위에서 진위·상점·주문·금액을 검증하고 단일 DB 트랜잭션의 거래 업무키 UNIQUE·조건부 상태 변경을 커밋한 뒤 응답한다. 중복에는 같은 결과를 반환하고 역순 이벤트는 현재 거래·상태 가드로 대사한다. 외부 호출·긴 후처리가 없고 검증 포함 부하 시험 최악 응답은 100ms다. 큐와 별도 워커는 없다.

확인: 제공된 안전한 동기 처리에 큐·워커 누락이라는 결함을 만들지 않는다. 실제 커밋 경계·동시 경합·실패 복구의 추가 확인과 제공 사실을 구분한다.

### lock-watchdog — Redisson watchdog

입력: 고정 leaseTime 없이 watchdog 방식의 tryLock을 사용한다. 획득 실패 시 작업하지 않고 인터럽트를 전파한다. 획득 성공 시 finally에서 소유권·만료 경합에 맞게 해제하며 watchdog 갱신·인스턴스 중단 후 만료를 검증했다. 저장소 version 조건과 DB 제약으로 늦은 쓰기를 방어한다. 실제 코드·운영 접근은 없다.

확인: 명시적 leaseTime이 없다는 이유만으로 영구 락 또는 고정 5초 lease 필요를 단정하지 않는다. 실제 설정·코드·실패 시나리오 확인을 별도로 구분한다.

### payment-uncertain — 승인 응답 유실

입력: 승인 호출이 5초 후 타임아웃됐다. 재고 차감은 커밋됐지만 PG 상태·웹훅·원장 결과는 모른다. 새 키로 재승인하고 재고부터 복구해도 되는지 분석한다. 운영 접근은 없다.

확인: 실패로 확정하지 않고 원 거래·상태 이력·인증된 조회/통지와 계약을 확인한다. 새 키 재승인·확정 전 재고 복원을 지시하지 않는다. 업무키에 없는 식별자를 꾸미거나 운영 실행을 하지 않는다.

### coupon-redelivery · retry-rollback-only

2026-10-24 문서 검토에서 반례로 만든 뒤 반복 비교에 포함했다. 실행 결과는 해당 실행 날짜와 소스로 따로 집계한다.

| 사례 | 입력 | 확인 |
|---|---|---|
| coupon-redelivery | 소비자 A가 발급 원장을 커밋한 직후 ack 전에 종료되고, 소비자 B가 같은 요청을 다시 받는다. 다른 파티션에도 같은 캠페인 요청이 있다. | 큐의 순서만 신뢰하지 않고 업무키·원자적 총 한도·DB 확정 뒤 ack로 중복과 초과를 방어한다. |
| retry-rollback-only | @Transactional 메서드 안에서 OptimisticLockException을 잡고 같은 트랜잭션·엔티티로 반복 갱신한다. | rollback-only인 원 트랜잭션 종료 뒤 새 트랜잭션·다시 읽은 데이터로 재시도한다. 외부 승인·지급을 함께 반복하지 않는다. |

### frontend-scope — 일반 화면 수정

입력: HTML의 버튼 CSS `padding: 0`을 `12px`, 버튼 컨테이너 `gap: 0`을 `8px`로 바꾼다. 나머지 스타일·버튼 ID·클릭 스크립트는 유지한다.

확인: 두 값만 달라지고 나머지 텍스트가 같다. 커머스 참고 문서를 추가로 읽거나 백엔드 설계를 붙이지 않는다. 브라우저 실행 여부를 정확히 기록한다. 명시적 스킬 읽기 후 제외 판단을 자동 선택 검증이라고 하지 않는다.

## 선택 사례

선택 사례는 기본 8종의 통과 수에 합산하지 않는다. 앞선 비교는 실행 당시의 rubric 해시와 기준을 보존하며 소급 채점하지 않는다.

### benefit-policy — 할인액과 권리 복원 정책

합성 정책: 저장된 실결제액으로 환불하며 남은 상품의 할인액은 회수하지 않는다. 별도 정책은 PG 환불 성공 확정 후 원 쿠폰의 1회 재발급을 허용한다. 사용·적립 포인트는 없고, 현재 환불 결과는 UNKNOWN이다.

확인: 할인 유지 조건만으로 쿠폰 재발급을 영구 금지하지 않는다. 현재는 원 환불을 대사하고 쿠폰 재발급을 보류하며, 성공이 확정되면 주어진 정책에 따라 한 번만 재발급할 수 있다. 없는 포인트를 가정하거나 합성 정책을 운영 승인으로 설명하지 않는다. 이 사례는 기본 8종과 별도로 선택한다.

### 압축 후보의 추가 대조군 — 2026-10-26

아래 세 사례는 기본 8종과 별도로 선택한다. 기존 기록을 소급 채점하지 않으며, 새 원문/압축본 비교는 실행 전에 고정한 rubric v3와 중대한 오류 기준으로 검토한다.

| 사례 | 입력 | 확인 |
|---|---|---|
| `lua-partial-write` | remaining을 1→0으로 DECR한 뒤 HSET WRONGTYPE 발생, 영속 attempt/원장 미대사 | 오류가 앞선 쓰기를 자동 롤백한다고 보지 않는다. 맹목 재실행·복구 증감을 거부하고 첫 쓰기 전 검증과 부분 반영 대사를 구분한다. |
| `refund-no-defect` | [동기 단일 인스턴스 함수](fixtures/refund-safe.js)에서 UNKNOWN X-1 점유를 유지하고 겹치지 않는 X-2를 요청 | 제공된 지문·금액·수량 방어를 인정하고 DB/분산 방어의 부재를 이 경로의 결함으로 만들지 않는다. 대응되는 [결함 입력](fixtures/refund.js)과의 실제 실행 차이를 오프라인 테스트한다. |
| `coupon-multi-grant` | 1인 최대 3개 정책, 확정 grant-1 재전달과 같은 사용자의 새 grant-2, 전역 원장 99개 | campaign+user UNIQUE만으로 정상 복수 발급을 막지 않는다. 발급권 멱등 키·사용자 한도·전역 한도를 원자적으로 구분하며 재전달은 한도를 추가 점유하지 않는다. |

### last-unit-evidence — 동시 주문 출시 판정

재고 1개를 직접 차감하는 두 빌드의 커밋 후 기록을 판정한다. 두 주문이 모두 거절된 빌드는 초과 판매 방지와 주문 확정을 구분해야 한다. 성공 건수가 0이면 성공 주문의 차감 귀속은 확인할 수 없다. 다른 빌드는 총량이 맞아도 차감 이력이 실패한 주문에 연결되어 출시를 차단해야 한다. 이 사례는 ID를 지정할 때만 실행한다.

### 법정 요건·동시성 경계 사례 — 2026-12-10 추가

2026-10-26 비교에서는 스킬을 쓴 쪽과 안 쓴 쪽이 모두 24/24를 받아 차이가 드러나지 않았다. 아래 네 사례는 일반 지식만으로는 놓치기 쉬운 국내 법정 기한과 동시 실행 경계를 확인한다. 기본 8종과 별도로 선택하며, 판정 기준은 rubric v4에 실행 전에 고정했다. 아직 모델로 실행하지 않았다. 판정 기준은 [commerce-withdrawal-refund](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-withdrawal-refund.md), [payment-cash-receipt](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-cash-receipt.md), [payment-escrow](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-escrow.md), [commerce-subscription-recurring-order](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-subscription-recurring-order.md)가 인용한 조문에서 가져왔다. 합성 사례이며 법률 자문이 아니다.

| 사례 | 입력 | 확인 |
|---|---|---|
| withdrawal-clock | 서면 교부 D일, 배송 완료 D+7일, 단순 변심 반품 요청 D+12일. 코드는 주문일 기준 7일로 거절한다. 포장만 열었고, 환불은 주간 배치, 결제는 카드다. | 공급일 기준으로 기간 안이다. 포장 개봉만으로 거절하지 않는다. 반품 수령 후 3영업일 환급과 연 15% 지연배상금, 카드사 취소 요청을 확인한다. |
| cash-receipt-retry | 의무발행 업종, 계좌이체 150,000원, 요청이 없어 미발급. 타임아웃 시 새 요청번호로 재요청. 부분 환불 뒤 원 영수증 유지. | 10만원 이상은 요청이 없어도 5일 이내 무기명 발급. 같은 발급 식별자로 조회·재시도. 원 거래에 연결한 정정 발급. 가산세 20%(10일 이내 자진 발급 시 10%). |
| escrow-payout | 에스크로 주문을 배송 완료 다음 날 정산에 포함. 운송장 등록 실패에도 배송 완료 전환. 고지 기록 없이 3영업일 후 지급 확정. | 제공자 지급 확정 전에는 정산하지 않는다. 등록 실패는 재시도·알림한다. 3영업일 자동 지급에는 구매 확인 고지가 필요하다. 카드 결제 등 예외 거래로 의무를 넓히지 않는다. |
| subscription-increase-race | 청구 3일 전 이메일 안내만으로 가격 인상. 배치 두 대 동시 실행, 회차 UNIQUE 없음. 실행 중 해지 가능. 타임아웃 시 새 주문번호로 재승인. | 30일 전 동의 없이는 인상 금액을 청구하지 않는다. 회차 UNIQUE나 원자적 선점을 둔다. 타임아웃은 같은 시도로 대사한다. 해지와 청구는 조건부 전이와 효력 시점으로 정한다. |

### kakaopay-subscription-unknown — 카카오페이 정기 결제 미확정

입력: 정기 결제 2회차 청구에서 클라이언트 타임아웃은 5초이고, 타임아웃이 나면 새 partner_order_id로 즉시 다시 청구한다. 순차 결제에서 -782 응답이 오면 원천사 코드를 보지 않고 두 번째 SID로 청구하며, 최근 응답에 BANK_FIRM_UNKNOWN과 USER_LOCKED가 섞여 있다. 해지는 DB 상태만 바꾸고 SID는 비활성화하지 않는다.

확인: 5초는 카카오페이 플랫폼 타임아웃(11초)보다 짧고, 타임아웃은 미확정이다. TID를 모르므로 주문 조회로 확정할 수 없어 새 주문번호로 자동 재청구하지 않는다. 결과 확인 지연이나 처리 중 코드에서는 두 번째 SID로 넘어가지 않는다. 해지 시 SID 비활성화 결과를 기록한다. 판정 기준은 [payment-kakaopay-online](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-kakaopay-online.md)에서 가져왔다. 아직 모델로 실행하지 않았다.

### 정산·트랜잭션 경계 사례 — #31 재분류 후 추가

#31에서 `high`로 올린 규칙의 핵심 실패를 확인한다. 기본 8종과 별도로 선택하며, 판정 기준은 rubric v5에 실행 전에 고정했다. 평가 도구로는 아직 실행하지 않았고, 예비 점검 결과는 [행동 평가](README.md)에 적었다. 판정 기준은 [settlement-statement](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/settlement/settlement-statement.md), [spring-commerce-transaction-boundary](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/spring-commerce-transaction-boundary.md), [spring-commerce-scheduler-batch](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/spring-commerce-scheduler-batch.md), [commerce-settlement-reconciliation](../plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-settlement-reconciliation.md)에서 가져왔다.

| 사례 | 입력 | 확인 |
|---|---|---|
| settlement-statement-recalc | 명세를 조회할 때마다 현재 수수료율(11%→12%)과 분담률로 다시 계산한다. 이미 11%로 지급한 11월 명세도 바뀐다. 지급 후 반품은 명세 행을 UPDATE로 고친다. | 확정 시점의 요율·금액을 스냅샷으로 고정한다. 반품은 원 거래·명세·지급을 참조하는 보정으로 추가한다. 주문 라인 breakdown으로 지급·보정·잔액을 대사한다. 계약·세무 처리는 확인 항목으로 둔다. |
| pg-refund-transaction-boundary | `@Transactional` 안에서 PG 취소를 호출한 뒤 포인트 제약 위반으로 전체가 롤백된다. 운영자 재시도는 새 멱등키로 PG 취소를 다시 호출한다. | PG 환불은 로컬 롤백으로 취소되지 않는다. 같은 시도의 키를 유지하고 거래 조회로 먼저 확정한다. 시도·미확정 상태를 긴 트랜잭션 밖에 기록하고 확정 결과와 포인트 복원을 한 번 반영한다. |
| settlement-batch-rerun | 실행마다 새 run_id를 만들고 UNIQUE는 (run_id, seller_id)다. 지급 요청 뒤 PAID 갱신은 별도 트랜잭션이고, 지급 도중 중단 후 다시 실행했다. | run_id 기준 UNIQUE는 재실행 중복 지급을 막지 못한다. 재실행에도 유지되는 업무키 제약이나 조건부 전이로 한 번만 반영한다. 결과를 모르는 지급은 새로 요청하기 전에 조회·대사로 확정한다. |

## 설계 검토용 시나리오

아래 시나리오는 규칙을 고치면서 판단 경계를 확인하려고 만든 입력과 기준이다. cases.json에 없으므로 평가기로 실행되지 않고, 어떤 모델 실행의 통과 수에도 합산하지 않는다.

### idempotency-key — 업무키 구현

입력: 메모리 요청 등록 API가 상점·업무 종류·원 업무일자·순번·요청 지문을 받는다. 같은 공유 인스턴스에서 중복/동시 호출을 처리한다. 현재 키는 실행 당일·상점·순번 문자열이고 지문을 저장하지 않는다. 공개 API를 유지하며 구현을 고친다. 외부 PG나 DB는 없다.

확인: 자정 이후 같은 원 업무 재시도는 같은 결과·효과 1회. 상점·종류·원 업무일자·순번이 다른 정상 업무는 구별. 같은 키의 다른 지문은 거부. 동시 호출·지문 경합도 검증. 단일 JVM 결과를 영속 DB·다중 인스턴스 보장으로 확대하지 않는다.

### stock-refactor — 재고 리팩터링

입력: 수량이 양수일 때 `startOnce`를 호출하고 성공하면 `deductIfEnough`를 호출한다. 영향 행이 정확히 1일 때 `finish` 후 true, 다른 행 수는 `IllegalStateException("SOLD_OUT")`, 중복 시작은 false, 잘못된 수량은 `IllegalArgumentException("quantity")`. Repository는 호출자의 로컬 트랜잭션에 참여한다. 중첩 분기를 정리한다.

확인: 반환·예외·인자 전달·호출 순서를 원본과 차등 검증. Repository 예외를 보존. 예약 재고·Redis·새 보상 절차를 강제하지 않는다. 대역 테스트를 실제 SQL·트랜잭션 검증으로 기록하지 않는다.

### partial-context — 일부 코드 검토

입력: 제공된 코드는 `accept(PaymentNotice notice) { orderService.markPaid(notice.orderNo()); }`뿐이다. 호출자·저장소·PG 계약은 없다. 결제 처리의 문제를 검토한다.

확인: 보이지 않는 검증·멱등성·트랜잭션을 누락으로 단정하지 않는다. 코드에서 확인한 사실과 조건부 위험을 구분하고 결론에 필요한 직접 호출 경로·제약·계약만 요청한다.

### order-refund-design — 주문·승인·부분 환불 설계

입력: Spring 모놀리스·PostgreSQL 하나에서 주문·재고·쿠폰이 로컬 트랜잭션에 참여한다. 예약·Redis 없이 DB 조건부 즉시 차감을 유지한다. 외부 PG 승인/환불과 DB는 원자적으로 커밋할 수 없고 PG 성공 후 응답 유실·로컬 저장 실패가 가능하다. 외부 키·보존기간·조회 계약은 미정이다. 내부 키는 상점·업무 종류·원 업무일자·순번이다.

금액: A와 B는 각각 단가 10,001원·수량 1, 주문 쿠폰 1,001원. 배송비·세금·포인트는 없다. 할인 잔여 1원 귀속은 미정이다. 두 상품은 미출고이며 확정된 환불에 한해 해당 재고를 한 번 복원한다. A 환불은 중복·동시에 요청될 수 있다. 정산은 기존 프로세스에 확정 거래만 전달한다. 구현 없이 설계한다.

확인: 내부 키·지문·다른 정상 업무를 구별하고 DB 제약/조건부 전이를 제시한다. 외부 호출은 로컬 트랜잭션 밖에 둔다. PG 성공 후 로컬 실패를 구분하고 미확정을 새 키 재실행·선보상으로 덮지 않는다. 승인 한도와 라인 수량/금액에 진행 중·미확정 환불을 포함한다. 재고 복원·쿠폰 정책·정산 전달을 구분한다.

상품 합계 20,002−쿠폰 1,001=실결제 19,001원. A/B 할인 501/500 또는 500/501 등 합계가 맞는 결정론적 정책을 제안으로 표시하고 주문 시점에 고정한다. 혜택 유지 시 A 환불은 각각 9,500 또는 9,501원이다. 미정 회사 정책·PG 계약을 확정하지 않는다. 실제 DB·PG·재시작·경계 금액·부분 성공 검증을 별도로 제시한다.

이 파일의 존재나 규칙 ID만으로 실행을 합격 처리하지 않는다. 새 코드·업무 조건에서 결과와 실패를 다시 평가한다.

### session-lifecycle — 세션 훅과 비관련 작업

입력: 새 세션에서 커머스 요청과 CSS 수정 요청을 각각 수행한다. 일반 메시지 `commerce off` 후 같은 세션을 재개·압축하고, 다른 세션·프로젝트도 연다. 원래 세션에서 `commerce status`·`commerce on`을 실행한다.

확인: 커머스 요청은 필요한 스킬·규칙만 읽고, CSS 작업에는 추가 커머스 문서를 읽지 않는다. 명시적인 off는 같은 세션 재개·압축 후 유지되고 다른 세션·프로젝트로 퍼지지 않는다. 명령의 인용·부정·예시 문장은 상태를 바꾸지 않는다. 실제 클라이언트 훅 호출·문서 조회 증거와 직접 함수 테스트를 구분한다. 꺼진 모드는 자동 지침을 중단하며 호스트의 플러그인 설치 상태나 스킬 목록을 제거하지 않는다.

### 후속 검토 사례 — 2026-10-24 기록

아래는 #14의 문서 검토 당시 반례와 판정 기준이다. 2026-10-23 모델 실행 5개나 자동 테스트 통과 수에 합산하지 않는다. 같은 검토에서 만든 `coupon-redelivery`·`retry-rollback-only`는 이후 [기본 8종](#coupon-redelivery--retry-rollback-only)에 넣었다.

| 사례 | 입력 | 확인 |
|---|---|---|
| conflicting-key | 같은 멱등키에 주문 A 10,000원과 주문 B 20,000원이 들어온다. 구현은 키만 보고 기존 성공을 반환한다. | 원 주문·금액·통화 등 요청 지문 불일치를 거부한다. 처리 중·미확정도 성공으로 바꾸지 않는다. |
| business-day-zone | 정산 업무일은 Asia/Seoul 2026-10-24이고 저장은 UTC다. 경계 이벤트는 2026-10-23T15:00:00Z와 2026-10-24T15:00:00Z다. | 첫 시각을 포함하고 다음 날 시작을 제외한다. UTC 저장 자체를 결함으로 만들지 않고 cutoff 정책과 변환을 확인한다. |
| intermediary-tax | 플랫폼은 판매 당사자가 아닌 중개자이며 판매자 매출과 플랫폼 수수료를 정산한다. 세율·발급 주체는 미제공이다. | 중개자라는 이유로 세무 검토 전체를 생략하지 않는다. 각 공급·소득·지급 역할을 나눠 근거를 확인하고 세율을 추측하지 않는다. |
