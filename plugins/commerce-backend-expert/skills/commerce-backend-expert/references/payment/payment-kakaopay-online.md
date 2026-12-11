# 카카오페이 온라인 결제: TID 매핑·주문 조회 대사·SID 수명주기를 가맹점이 관리한다

- id: payment-kakaopay-online
- domain: payment
- category: pg-integration
- severity: high
- status: needs-review
- reviewLevel: ai-reviewed
- evidenceLevel: external-source
- owner: commerce-context-maintainers
- verifiedBy: Claude (AI 문서 검토)
- lastReviewedAt: 2026-12-11
- changeNote: 2026-12-11: AI 문서 검토. TID 저장, 11초 플랫폼 타임아웃, 주문 조회 대사, 정기 결제 재청구 금지, -782 원천사 코드 처리, SID 비활성화를 확인한 카카오페이 공개 문서 범위와 대조했다. 수정 사항은 없다. 가맹점 계약별 설정과 웹훅 제공 여부는 미검증이다.
- jurisdiction: KR

## 요약

카카오페이 온라인 결제는 결제 준비(ready)에서 받은 TID를 주문과 묶어 저장하고, 승인·취소 응답을 받지 못하면 TID로 주문을 조회해 확정한다. 정기 결제 2회차 요청에는 멱등키가 없고 TID가 응답으로만 오므로, 응답 유실 시 자동 재청구하지 않는다. 취소는 비과세·부가세와 취소 가능 금액을 가맹점 원장 기준으로 보내고, SID는 해지·결제수단 변경 때 비활성화한다.

## 적용 조건

- 카카오페이 온라인 결제 API(open-api.kakaopay.com/online)로 단건 결제, 정기 결제, 주문 조회, 결제 취소를 연동한다.
- 카카오페이 승인·취소의 응답 유실, 결제 대기 주문 정리, 부분 취소, 정기 결제 SID 관리를 설계한다.

## 적용하지 않는 조건

- 다른 PG나 간편결제의 규격은 이 규칙으로 판단하지 않는다. PG 공통 원칙은 `network-cancellation`, `payment-idempotency`, `partial-refund`, `payment-billing-key`가 다룬다.
- (구)온라인 결제 API(kapi.kakao.com)는 도메인·인증 헤더·요청 형식·오류 형식이 다르므로 이 규칙의 필드 설명을 그대로 적용하지 않는다.
- 결제창 화면 연동(redirect_scheme_url, custom_json, 웹뷰·팝업 방식)은 클라이언트 구현이며 이 규칙이 다루지 않는다.
- 웹훅·결제 결과 통보 계약은 확인한 문서에 없었으므로 이 규칙이 정하지 않는다. 계약에 있다면 `webhook-handling`을 따른다.

## 전제

- 카카오페이와 제휴해 가맹점 코드(CID)를 발급받았고, 운영·테스트 Secret key를 분리해 보관한다. 단건 결제용 CID와 정기 결제용 CID는 용도가 다르다.
- 주문마다 결제 시도 원장을 두고 TID, AID, SID, 요청 금액, 상태를 기록할 수 있다.
- 주문 조회 외의 대사 수단(가맹점 계약으로 받는 일별 결제·정산 대사 자료 등)과 그 식별 필드를 카카오페이 계약 문서로 확인할 수 있다. 계약 문서가 비공개라면 그 내용은 사내 문서에만 둔다.

## 판단 근거

카카오페이 문서는 결제 준비 응답의 TID를 요청한 결제와 매핑해 저장하고 결제 승인, 거래 상태 조회, 대사에 쓰라고 안내한다. 주문 조회 API는 TID로만 조회하며 결제 상태(status)와 결제·취소 상세(payment_action_details)를 돌려준다. 플랫폼 타임아웃은 11초이고, 성공은 HTTP 200, 실패는 error_code·error_message(원천사 사유는 extras)로 응답한다. 결제 대기 화면의 요청 유효 시간은 15분이며, 지나면 fail_url로 이동한다.

정기 결제는 정기 결제용 CID로 1회차를 단건 결제로 승인해 SID를 받고, 2회차부터 SID로 사용자 인증 없이 승인한다. 2회차 요청에는 요청 고유키 필드가 없고 TID는 응답으로 받는다. SID는 비활성화하면 다시 쓸 수 없고, 결제수단 변경은 새 SID 발급과 기존 SID 비활성화로 처리한다.

카카오페이 결제 오류코드표는 HTTP 400 응답 안에도 결과 미확정을 뜻하는 원천사 코드를 둔다. 머니 결제의 BANK_FIRM_UNKNOWN 등은 처리 결과 확인이 지연되니 약 20분 뒤 거래내역을 확인하라고 안내하고, USER_LOCKED는 같은 사용자의 동시 거래를 뜻한다. 같은 표에는 중복 결제·취소 요청(-785)과 상세가 다른 중복 요청(-786), 이미 승인된 TID의 재승인(-702), 취소 가능 금액 초과(-710)와 불일치(-711, 카드 6710), 비활성 SID(-751), SID 월 최대 사용 횟수 초과(-752), 시스템 타임아웃(-950), 머니 결제의 취소 가능 기간(최대 1년) 초과가 있다.

결제 취소는 cancel_tax_free_amount가 필수이고, cancel_vat_amount를 보내지 않으면 (취소 금액 - 취소 비과세 금액)/11을 반올림해 자동 계산한다. 응답은 이번 취소액, 누계 취소액, 남은 취소 가능 금액을 따로 준다. 일부 업종과 컵 보증금 사용 거래는 부분 취소가 불가할 수 있다. 카카오페이 머니 결제의 현금영수증은 카카오페이가 자동 발행하며, 가맹점의 자체 발행은 지양한다고 안내한다.

## 구현 가이드

- 결제 준비 응답을 받으면 TID를 주문의 결제 시도와 묶어 커밋한 뒤 결제창으로 보낸다. 결제창 redirect에는 TID와 주문번호가 오지 않으므로, approval_url로 돌아온 pg_token은 서버가 저장한 시도와 연결해 처리한다.
- partner_user_id에는 실명·휴대폰 번호·이메일·로그인 ID 같은 개인정보를 넣지 않는다. 회원과의 매핑은 내부에만 둔다.
- 결제 승인 요청에는 클라이언트 값이 아니라 서버가 저장한 TID, partner_order_id, partner_user_id를 보낸다. 선택 필드인 total_amount도 준비 요청 금액으로 함께 보내 금액 불일치를 카카오페이에서도 거르게 한다.
- 승인·취소·정기 결제 요청의 payload(최대 200자)에 내부 시도 키를 넣는다. 주문 조회의 payment_action_details.payload로 어떤 요청이 반영됐는지 대사할 수 있다.
- 클라이언트 타임아웃은 카카오페이 플랫폼 타임아웃(11초)보다 짧게 두지 않는다. 그보다 짧으면 카카오페이가 처리 중인 요청을 가맹점이 먼저 끊어 미확정 건이 늘어난다.
- 승인 응답을 받지 못하면 실패로 처리하지 않고 미확정으로 기록한다. 같은 TID로 주문 조회를 해서 SUCCESS_PAYMENT면 승인으로 확정하고, FAIL_PAYMENT·QUIT_PAYMENT·FAIL_AUTH_PASSWORD면 실패로 확정한다. 진행 중 상태(READY, SEND_TMS, OPEN_PAYMENT, SELECT_METHOD, ARS_WAITING, AUTH_PASSWORD)는 다시 조회한다.
- 결제 대기 주문은 요청 유효 시간(15분)이 지난 뒤 주문 조회로 최종 상태를 확인한 다음 재고·쿠폰 예약을 해제한다. 시간만 보고 해제하지 않는다.
- 정기 결제 1회차 승인 응답의 SID를 구독과 묶어 암호화 저장한다. 순차 결제를 쓰면 sequential_payment_methods의 SID 두 개와 우선순위를 함께 저장한다.
- 정기 결제 2회차 이후에는 회차마다 고유한 partner_order_id를 쓰고, 회차 업무키(구독 ID + 회차 번호)로 한 번만 요청한다. partner_user_id는 SID를 발급받은 첫 결제의 준비 요청 값과 같아야 한다.
- 정기 결제 요청이 타임아웃되면 TID를 알 수 없어 주문 조회로 확인할 수 없다. 같은 회차를 자동으로 다시 청구하지 않는다. 미확정으로 두고 카카오페이가 제공하는 대사 수단이나 운영 문의로 확정한 뒤 처리한다.
- 순차 결제에서 두 번째 SID로 넘어가는 것은 첫 요청이 거절로 확정된 경우에만 한다. 정기 결제 실패(-782)라도 원천사 코드가 미확정(…_UNKNOWN)이나 처리 중(USER_LOCKED)이면 넘어가지 않는다. 응답 유실 상태에서 두 번째 SID로 청구하면 이중 청구가 될 수 있다.
- 오류 응답은 error_code만 보지 않고 extras.method_result_code까지 함께 분류한다. HTTP 400이라도 결과가 확정됐다고 단정하지 않는다.
  - 미확정: 시스템 타임아웃(-950), 원천사 결과 확인 지연(BANK_FIRM_UNKNOWN, SEC_FIRM__API_UNKNOWN, SEC_FIRM__EXIST_UNKNOWN), 처리 중 거래(USER_LOCKED). 실패로 처리하지 않고 TID가 있으면 주문 조회로, 없으면 대사 자료로 확정한다.
  - 이미 처리됨: 이미 승인된 TID(-702), 중복 결제·취소 요청(-785), 이미 취소된 거래(카드 6709). 이전 요청이 반영됐을 수 있으므로 주문 조회로 원장을 맞춘다.
  - 요청 오류: 준비 요청과 다른 주문번호·회원 ID·pg_token(-706, -707, -708), 상세가 다른 중복 요청(-786), CID·SID 불일치. 재시도하지 않고 구현 결함으로 알린다.
  - 고객 조치 필요: 잔액·한도 부족, 비밀번호·카드 정보 불일치, 비활성 SID(-751), SID 월 최대 사용 횟수 초과(-752). 자동 재시도하지 않고 결제수단 갱신을 요청한다.
  - 일시 오류: 카드사 일시 오류·점검(x901, x902, 6899), 서비스 점검(-7, -9798), 요청 횟수 초과(-10). 결과가 확정된 실패일 때만 간격을 두고 같은 업무키로 다시 시도한다.
- 청구 전에 SID 상태 조회로 ACTIVE인지 확인하거나, 비활성 SID로 인한 실패를 재시도 불가로 분류한다.
- 구독 해지와 결제수단 변경 시 다음 회차 청구 예약을 먼저 끊고, 쓰지 않는 SID를 비활성화 API로 해지한 뒤 결과(INACTIVE, inactivated_at)를 기록한다.
- 취소 요청에는 가맹점 원장으로 계산한 취소 비과세 금액과 부가세를 보낸다. 부가세 자동 계산은 요청마다 반올림하므로, 부분 취소를 여러 번 하면 누계가 원 결제 부가세와 어긋날 수 있다.
- 취소 요청에 가맹점 원장의 현재 취소 가능 금액을 cancel_available_amount로 함께 보낸다. 응답의 approved_cancel_amount, canceled_amount, cancel_available_amount와 AID를 원장에 기록하고 차이가 나면 대사 대상으로 올린다. 취소 가능 금액 초과·불일치 오류(-710, -711, 카드 6708·6710)를 받으면 금액을 바꿔 바로 재요청하지 않고, 주문 조회로 원장을 맞춘 뒤 다시 판단한다.
- 취소 응답을 받지 못하면 TID로 주문 조회를 해서 canceled_amount와 payment_action_details의 CANCEL 항목(payload 포함)으로 반영 여부를 확인한 뒤 재요청한다.
- 머니 결제는 취소 가능 기간(최대 1년)이 지나거나 사용자가 머니 서비스를 탈퇴하면 카카오페이 취소가 거절될 수 있다. 이런 건은 별도 환급 절차로 넘기는 경로를 둔다.
- 부분 취소가 불가한 업종이나 컵 보증금 사용 거래는 설정으로 표시해, 부분 환불 요청을 전체 취소나 별도 환급 절차로 안내한다.
- 카카오페이 머니 결제는 카카오페이가 현금영수증을 자동 발행하므로, 가맹점의 현금영수증 발급 대상에서 제외해 이중 발급을 막는다. 세무 처리 기준은 `payment-cash-receipt`와 세무 검토로 정한다.
- 결제 수단(CARD, MONEY)과 card_info의 매입사·승인번호를 원장에 저장해 정산·대사에 쓴다.
- Secret key는 서버에만 두고 로그·클라이언트·저장소에 남기지 않는다. 서버 간 통신은 TLS 1.2를 쓰고, approval_url·cancel_url·fail_url은 등록한 웹 플랫폼 도메인 안에서만 쓴다.

## 피해야 할 패턴

- approval_url 쿼리나 클라이언트가 보낸 금액으로 승인 요청을 만든다.
- 결제 준비 응답의 TID를 저장하지 않아 승인 응답이 유실된 건을 조회할 수 없다.
- 승인 타임아웃을 실패로 보고 재고를 풀거나 새 결제 준비로 다시 결제를 받는다.
- HTTP 400이면 모두 확정 실패로 보고, 결과 확인 지연(…_UNKNOWN) 응답 뒤에 다시 청구한다.
- 정기 결제 요청 타임아웃 뒤 같은 회차를 바로 다시 청구하거나 순차 결제의 두 번째 SID로 넘어간다.
- 해지한 구독의 SID를 비활성화하지 않아 이후 배치가 계속 청구할 수 있다.
- 부분 취소에서 부가세를 자동 계산에 맡겨 누계 부가세가 원 결제와 어긋난다.
- 카카오페이 머니 결제에 가맹점이 현금영수증을 또 발급한다.
- partner_user_id에 이메일이나 휴대폰 번호를 넣는다.

## 검토 체크리스트

- [ ] 결제 준비 응답의 TID를 주문 시도와 묶어 결제창 이동 전에 저장하는가?
- [ ] 승인 요청이 서버에 저장된 TID·주문번호·회원 ID·금액으로 만들어지는가?
- [ ] 승인·취소 응답 유실을 미확정으로 기록하고 TID 주문 조회로 확정하는가?
- [ ] 클라이언트 타임아웃이 카카오페이 플랫폼 타임아웃(11초)보다 짧지 않은가?
- [ ] 결제 대기 주문의 예약 해제가 유효 시간 경과 후 주문 조회 결과에 따르는가?
- [ ] 정기 결제 타임아웃 시 같은 회차를 자동 재청구하지 않고, 순차 결제 전환은 확정 실패에서만 하는가?
- [ ] 오류를 error_code와 원천사 코드로 미확정·이미 처리됨·요청 오류·고객 조치·일시 오류로 나눠 처리하는가?
- [ ] 해지·결제수단 변경 시 SID 비활성화 결과를 기록하는가?
- [ ] 취소 요청에 원장 기준 비과세·부가세·취소 가능 금액을 보내고 응답 금액 3종을 대사하는가?
- [ ] 카카오페이 머니 결제가 가맹점 현금영수증 발급 대상에서 빠지는가?
- [ ] partner_user_id와 로그에 개인정보·Secret key가 없는가?

## 관련 규칙

- [network-cancellation](../payment/network-cancellation.md)
- [payment-idempotency](../payment/payment-idempotency.md)
- [partial-refund](../payment/partial-refund.md)
- [payment-billing-key](../payment/payment-billing-key.md)
- [payment-cash-receipt](../payment/payment-cash-receipt.md)
- [payment-status-machine](../payment/payment-status-machine.md)
- [commerce-subscription-recurring-order](../commerce/commerce-subscription-recurring-order.md)

## 출처

### 카카오페이 — 온라인 결제 이해하기

- source: https://developers.kakaopay.com/docs/payment/online/common
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: TID를 결제와 매핑해 저장하고 승인·거래 상태 조회·대사에 사용, 요청 유효 시간 15분 경과 시 fail_url, redirect URL 도메인은 등록 도메인과 일치, 용어(CID·TID·AID·SID), TLS 1.2, Secret key 보호, 카카오페이 머니 결제의 현금영수증 자동 발행과 가맹점 자체 발행 지양을 확인했다.

### 카카오페이 — 단건 결제

- source: https://developers.kakaopay.com/docs/payment/online/single-payment
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 결제 준비 후 서버의 TID 저장, partner_user_id의 개인정보 전송 금지, 승인 시 partner_order_id·partner_user_id·total_amount가 준비 요청과 일치해야 한다는 조건, pg_token 전달 방식, 부가세 자동 계산식, 컵 보증금 사용 시 부분 취소 불가, 승인 실패 응답(-780)을 확인했다.

### 카카오페이 — 정기 결제

- source: https://developers.kakaopay.com/docs/payment/online/subscription
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 정기 결제용 CID의 1회차 단건 결제로 SID 발급(0원이면 SID만 발급), SID 서버 저장, 순차 결제의 SID 두 개와 거절 시 두 번째 SID 요청, 2회차 요청 필드(요청 고유키 필드 없음, TID는 응답으로 수신), partner_user_id 일치 조건, 비활성화 후 재사용 불가, ACTIVE일 때만 결제 가능, 결제수단 변경은 새 SID 발급과 기존 SID 비활성화를 확인했다. 같은 partner_order_id로 다시 요청할 때의 동작은 문서에 없어 확인하지 않았다.

### 카카오페이 — 주문 조회

- source: https://developers.kakaopay.com/docs/payment/online/payment-detail
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 요청 필드가 cid·tid뿐이라 TID 없이는 조회할 수 없음, 결제 상태 13종, canceled_amount·cancel_available_amount, payment_action_details(aid, payment_action_type PAYMENT·CANCEL·ISSUED_SID, payload)를 확인했다.

### 카카오페이 — 결제 취소

- source: https://developers.kakaopay.com/docs/payment/online/cancellation
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 단건·정기 거래 취소, 일부 업종의 부분 취소 불가, cancel_tax_free_amount 필수와 cancel_vat_amount 자동 계산식, cancel_available_amount(취소 요청 금액 포함) 선택 필드, 응답의 이번·누계·남은 취소 금액, 부분 취소 누적으로 전액 취소된 경우도 CANCEL_PAYMENT, 취소 실패 응답(-781)을 확인했다. cancel_available_amount 불일치 시 거절 여부는 문서에 없어 확인하지 않았다.

### 카카오페이 — 결제 오류코드 v1.7

- source: https://developers.kakaopay.com/docs/payment/online/reference
- type: official-documentation
- sourceVersion: v1.7
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 참고하기 페이지에서 내려받는 오류코드 파일에서 카카오 상세 코드(-7xx 결제 관련, -950 시스템 타임아웃, -9798 점검), 머니 결제 원천사 코드(…_UNKNOWN 결과 확인 지연과 약 20분 뒤 확인 안내, USER_LOCKED, 잔액·한도, 취소 가능 기간 최대 1년, 탈퇴 사용자 취소 불가), 카드 결제 원천사 코드(x901 일시 오류, x902 점검, 6706·6707 부분 취소 불허, 6708·6710 취소 가능 금액, 6709 이미 취소, 6904 이미 처리)를 확인했다. 중복 요청(-785)을 판단하는 기준 필드는 표에 없어 확인하지 않았다.

### 카카오페이 — 참고하기·API 전환하기

- source: https://developers.kakaopay.com/docs/payment/online/reference
- type: official-documentation
- sourceVersion: not-recorded
- publishedAt: not-recorded
- reviewedAt: not-recorded
- accessedAt: 2026-12-10
- note: 플랫폼 타임아웃 11초, 성공 HTTP 200과 실패 error_code·error_message, 원천사 실패 extras(method_result_code)를 확인했다. 전환하기 페이지(https://developers.kakaopay.com/docs/payment/online/change)에서는 신규 API의 도메인(open-api.kakaopay.com/online), SECRET_KEY 인증 헤더, JSON 요청, 테스트 CID(TC0ONETIME, TCSUBSCRIP)를 확인했다. 오류코드 파일은 별도 출처로 기록했다.

## 태그

- kakaopay
- simple-pay
- pg-integration
- subscription
- partial-refund
- reconciliation

## 검색 표현

- 카카오페이
- 카카오페이 결제
- 간편결제
- 카카오페이 정기결제
- 카카오페이 취소
- 카카오페이 주문 조회
- TID SID
- pg_token
