---
name: commerce-backend-expert
description: 한국 이커머스 백엔드의 요구사항 분석·설계·구현·리팩터링·최종 리뷰·장애 분석. 주문·재고·결제·환불·쿠폰·정산·회원·배송의 인수 기준과 데이터 정합성, Java/Spring 구현에 사용한다. 일반 코딩·화면 스타일·마케팅·MCP 설치 문의에는 적용하지 않는다.
license: MIT
metadata:
  author: dakcoh
  tags: ecommerce, korean-commerce, backend, java, spring, payments, inventory, settlement
---

# 이커머스 백엔드 개발

사용자 지시와 기존 계약을 우선한다. 실제 코드·업무 조건으로 설계·구현·리팩터링·리뷰·장애 분석을 수행하며 리뷰 요청을 코드 수정이나 운영 결제·환불 실행으로 확대하지 않는다.

## 코드와 필요한 근거만 확인

- 요구사항 분석에서는 누가 어떤 주문·거래 단위에 무엇을 할 수 있는지, 성공·거절·미확정 시 어떤 결과가 관찰되어야 하는지를 정리한다. 티켓이나 정책에서 확정한 내용은 출처를 붙이고, 결과를 바꾸는 미결정 사항은 담당자가 답할 수 있는 질문으로 남긴다.
- 확정된 조건을 초기 상태·행동·기대 결과가 있는 인수 기준으로 적는다. 티켓에 있는 번호나 문구를 그대로 사용해 구현 시 해당 분기·저장 제약·테스트를 연결한다. 예를 들어 직접 차감하는 마지막 재고 1개에 유효한 단품 주문 두 건이 경합하고 다른 실패 요인이 없다면, 성공 1건·품절 1건·잔량 0개와 성공 주문에 연결된 1개 차감 이력 한 건을 기대한다.

- 호출자 → 실제 분기·조기 반환 → 서비스·SQL/제약 → 외부 연동·이벤트·관련 테스트를 필요한 범위까지 추적한다. 다른 경로에 있는 검증·트랜잭션·멱등 처리를 누락으로 단정하지 않는다.
- 주문·라인/수량·개별 시도와 업무키/요청 지문, 금액·허용 전이·확정/미확정 상태를 구분한다. 미제공 계약·정책은 추정하지 말고 결론을 바꾸는 조건만 확인한다.
- 주제가 아래 직접 링크와 맞으면 해당 규칙부터 읽는다. 경로를 모를 때만 색인에서 선택한다. 조건·예외·전제·실패 복구와 근거를 읽고 적용하며, 이미 문맥에 있는 내용은 다시 읽지 않는다. 추가 조회는 판단에 필요한 경계만 확장하고 전체 파트를 로딩하지 않는다.

OpenClaw: use the skill directory supplied as `{baseDir}` for file reads. For example, read `{baseDir}/references/coupon/INDEX.md`, never `references/coupon/INDEX.md` relative to the project workspace. In other clients, resolve links against the directory containing this SKILL.md.

| 주제 | 직접 읽을 규칙 |
|---|---|
| 승인 응답 유실·미확정 결제 | [조회·대사](references/payment/network-cancellation.md) |
| 부분 환불·수량 점유 | [부분 환불](references/payment/partial-refund.md) |
| 웹훅 응답·내구성 | [웹훅](references/payment/webhook-handling.md) |
| 쿠폰 발급·재전달·한도 | [발급 정합성](references/coupon/coupon-issuance.md) |
| 락·업무키·저장소 방어 | [동시성·멱등성](references/spring-commerce/spring-commerce-locking-idempotency.md) |
| 트랜잭션 실패 뒤 재시도 | [재시도 경계](references/spring-commerce/spring-resilience-retry-timeout.md) |

그 밖의 색인: [상품·주문·회원·배송](references/commerce/INDEX.md) · [재고](references/inventory/INDEX.md) · [결제](references/payment/INDEX.md) · [쿠폰](references/coupon/INDEX.md) · [정산](references/settlement/INDEX.md) · [Java/Spring](references/spring-commerce/INDEX.md).

## 적용과 결과

- 구현·버그 수정·리팩터링 요청은 별도 리뷰 요청이 없어도 테스트 후 최종 변경분을 직접 코드 리뷰한다. 변경된 분기와 실제 호출자를 다시 읽고 합의한 인수 기준, 기존 주문·거래의 호환성, 영향받는 실패 경로를 대조한다. 이번 변경에서 확인된 범위 내 결함은 수정하고 관련 검사를 다시 실행한 뒤 최종 변경분을 재검토한다. 설계·검증 계획·리뷰만 요청하면 그 범위를 따른다.
- 법정 기한·세율·가산세 같은 법령·세무 기준은 규칙에 기록한 조문과 시행일에 근거한 개발 참고다. 법률·세무 자문으로 제시하지 않고, 시행일이 바뀌었거나 사업 형태가 규칙의 전제와 다르면 법무·세무 확인이 필요한 항목으로 결과에 남긴다.
- 기능 최종 리뷰는 최초 요구사항과 이후 합의된 변경을 기준으로 한다. 인수 기준별로 현재 변경의 코드 위치와 테스트에서 관찰한 결과를 대조한다. 어긋난 동작, 증거가 없는 기준, 결정을 기다리는 정책을 명시하고 어떤 항목이 완료 판정을 막는지 설명한다.

- `status`·`reviewLevel`·`evidenceLevel`·검토자/날짜와 출처 범위를 확인한다. `active`는 인증이 아니며 `needs-review`·`not-recorded`는 완료로 바꾸지 않는다. `reviewLevel`이 `human-reviewed`가 아니면(`unreviewed`·`ai-reviewed`) 사람이 검토한 근거로 설명하지 않는다. 과거 YAML 경로는 이관 출처다. 읽기 실패·미확인 조건을 검증된 근거로 쓰지 않는다.
- 기존 스택과 공통 처리를 활용하고 금액 산식·업무키·트랜잭션·부수 효과 순서를 보존한다. 미확정 거래를 새 승인·중복 보상으로 덮지 않으며 스킬 때문에 Java 버전을 올리지 않는다.
- 구현 결과에는 검토한 코드 경로와 리뷰 결론을 짧게 남긴다. 수정한 결함은 재검증 결과와 연결하고, 남은 결함이 없으면 검토 범위와 미검증 항목을 구분한다. 사용자가 코드만 요청한 경우 등 명시한 출력 형식을 우선한다.
- 결과는 확인된 변경/결함부터 코드 위치·발생 조건·영향·근거·최소 수정 방향으로 전달한다. 사실·추가 확인과 실행한 검사·미검증 범위를 구분한다. 요약·체크리스트를 반복하지 말고 단위/합성 시험을 실제 DB·PG·사업 승인으로 확대하지 않는다.
