<div align="center">

![Commerce Backend Expert 로고](docs/assets/logo.svg)

</div>

<h1 align="center">Commerce Backend Expert</h1>

<p align="center">
  <b>주문·결제·정산 코드를 구현하고,<br>돈과 재고가 어긋나는 지점을 코드와 원장으로 검증합니다.</b>
</p>

<p align="center">
  <a href="https://github.com/dakcoh/commerce-backend-expert/actions/workflows/ci.yml"><img src="https://github.com/dakcoh/commerce-backend-expert/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/dakcoh/commerce-backend-expert/releases"><img src="https://img.shields.io/github/v/release/dakcoh/commerce-backend-expert" alt="release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dakcoh/commerce-backend-expert" alt="license"></a>
</p>

<p align="center">Codex · Claude Code · Cursor · OpenClaw에서 쓸 수 있습니다 · <a href="README.en.md">English</a></p>

![타임아웃 뒤 환불을 새 키로 다시 요청하도록 바꾼 RefundService.java 변경을, commerce-review가 이중 환불 위험으로 출시 차단으로 판정하는 예시](docs/assets/hero-light.ko.svg#gh-light-mode-only)
![타임아웃 뒤 환불을 새 키로 다시 요청하도록 바꾼 RefundService.java 변경을, commerce-review가 이중 환불 위험으로 출시 차단으로 판정하는 예시](docs/assets/hero-dark.ko.svg#gh-dark-mode-only)

## 시작하기

**1. 설치합니다.** Codex나 Claude Code를 쓰는 프로젝트 폴더에서 실행합니다.

```bash
npx skills add dakcoh/commerce-backend-expert --skill commerce-backend-expert
```

**2. 새 채팅에서 요청합니다.** Codex에서는 `/` 대신 `$`를 붙입니다.

```text
/commerce-backend-expert 신규 주문의 무료배송 기준을 3만 원에서 4만 원으로 올려줘. 기존 주문 영수증에는 주문 당시 배송비가 그대로 나와야 해.
```

대표 스킬은 구현과 테스트를 마친 뒤 주문 생성과 영수증 조회 경로를 다시 리뷰합니다. Markdown 지침은 별도 API 키 없이 읽습니다. 세션 훅까지 쓰려면 [플러그인으로 설치](#플러그인으로-설치)하세요.

<details>
<summary><b>이렇게도 요청할 수 있습니다</b></summary>

| 작업 | 요청 예시 |
|---|---|
| 요구사항 분석 | “부분 환불을 허용하려고 해. 확정된 정책에서 인수 기준을 도출하고, 결정이 필요한 쿠폰 정책을 질문으로 남겨줘.” |
| 설계 | “예약 없이 DB에서 즉시 차감하는 재고와 결제 응답 유실 후 복구 경계를 설계해줘.” |
| 구현 | “날짜·순번 업무키로 중복 요청을 막고, 자정 이후 재시도와 요청 내용 충돌을 검증해줘.” |
| 검증 | “commerce-validation으로 결제 변경 뒤 체크아웃을 검증해줘. 격리된 통합 환경에서 승인 응답 유실과 웹훅 재전달을 재현하고, 고객 화면과 결제 원장을 대조해줘.” |
| 리팩터링 | “재고 차감 코드를 정리하되 반환·예외·트랜잭션·부수 효과 순서를 유지해줘.” |
| 장애 분석 | “승인 응답이 유실됐어. 원 거래와 상태 이력을 기준으로 확인할 순서를 정리해줘.” |
| 코드 리뷰 | “commerce-review로 이 환불 코드를 검토해줘. 호출자·상위 검증·저장소까지 확인하고, 실제 결함과 추가 확인을 구분해줘. 코드는 수정하지 마.” |
| 최종 리뷰 | “앞서 합의한 부분 환불 인수 기준별로 이 변경의 코드와 테스트 결과를 대조해줘. 완료 판정을 막는 항목이 있으면 알려줘.” |

결과에서 읽은 규칙·코드 위치·변경 내용·실행한 테스트와 미확인 조건을 확인하세요. 문서를 직접 제공한 경우에는 SKILL.md 경로를 명시합니다.

</details>

## 어떤 스킬을 쓰면 될까요?

세 스킬은 각각 단독으로 설치할 수 있습니다. 리뷰나 검증만 맡기려면 설치 명령의 `--skill`을 아래 이름으로 바꿉니다.

| 지금 하려는 일 | 선택할 스킬 | 함께 주면 좋은 자료 |
|---|---|---|
| **구현·수정** — 무료배송 기준을 바꾸고 과거 영수증은 보존하기 | [commerce-backend-expert](plugins/commerce-backend-expert/skills/commerce-backend-expert/SKILL.md) | 정책을 적용할 시점, 주문 생성·영수증 조회 코드, 기존 주문 예시 |
| **결제·환불 코드 리뷰** — 응답이 유실된 부분 환불을 다시 요청해도 되는지 검토하기 | [commerce-review](plugins/commerce-backend-expert/skills/commerce-review/SKILL.md) | 변경 diff, 결제사 응답 계약, 원거래와 환불 시도 이력 |
| **출시 전 검증** — 마지막 재고 한 개에 두 주문이 경합한 결과 판정하기 | [commerce-validation](plugins/commerce-backend-expert/skills/commerce-validation/SKILL.md) | 인수 기준, 두 요청의 응답, 커밋 후 재고와 차감 원장 |

## 무엇을 잡아 주나요?

일반 지식만으로는 놓치기 쉬운 돈·재고 정합성과 국내 요건을 다룹니다.

| 영역 | 확인하는 내용 | 규칙 |
|---|---|---|
| 국내 법정 요건 | 청약철회 기산일과 3영업일 환급, 현금영수증 의무발행과 가산세, 에스크로 구매 확인, 정기결제 증액 30일 전 동의 | [청약철회](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-withdrawal-refund.md) · [현금영수증](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-cash-receipt.md) · [에스크로](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-escrow.md) · [정기배송](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-subscription-recurring-order.md) |
| PG 연동 | 카카오페이 TID 저장과 주문 조회 대사, 정기 결제 타임아웃 시 재청구 금지, 오류 코드 분류, 빌링키·SID 해지 | [카카오페이](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-kakaopay-online.md) · [빌링키](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-billing-key.md) |
| 운영 장애 대응 | 미확정 결제 적체·환불 초과·정산 차이·재고 예약 누수를 찾는 SQL과 보정 순서 | [운영 런북](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-ops-runbook.md) |

법령은 조문과 시행일, PG 기준은 공식 문서를 출처로 기록했습니다. 모두 사람 검토 전인 `needs-review` 규칙이며 법률 자문이 아닙니다.

### 예시: 정산은 3건 다 됐는데, 왜 15,000원이 더 잡혔지?

![정산 배치 재시작 예시. 기대한 세 거래의 합계는 11,000원이다. 12,000원 거래가 중복되고 마이너스 3,000원 거래가 빠져 실제 합계는 26,000원이다.](docs/assets/settlement-restart-light.ko.svg#gh-light-mode-only)
![정산 배치 재시작 예시. 기대한 세 거래의 합계는 11,000원이다. 12,000원 거래가 중복되고 마이너스 3,000원 거래가 빠져 실제 합계는 26,000원이다.](docs/assets/settlement-restart-dark.ko.svg#gh-dark-mode-only)

합성 정산 배치를 재시작한 사례입니다. 스킬을 적용한 에이전트는 거래 ID별로 원장을 대조해 **e2 중복과 e3 누락**을 찾았고, 15,000원 과다 반영을 근거로 출시 차단을 권했습니다. [입력 CSV](benchmarks/fixtures/settlement-window.csv) · [평가 결과와 조건](benchmarks/operations-2026-11-19.md)

<details>
<summary><b>예시: 주문 한도 안인데 같은 수량을 두 번 환불하는 경우</b></summary>

주문 실결제액이 20,009원이고, X 상품 첫째 단위의 환불 6,669원이 미확정인 상황입니다. 새 업무키로 X 전체 13,339원을 환불하면 합계 20,008원은 주문 한도 안에 있지만, 같은 상품 수량을 다시 환불하게 됩니다.

이 스킬은 주문 총액뿐 아니라 라인·개별 수량의 점유, 미확정 거래, 요청 지문, 복원 시점을 함께 추적하도록 안내합니다. [합성 입력](benchmarks/fixtures/refund.js)과 [평가 방법·기록](benchmarks/README.md)을 공개합니다. 실제 DB·PG 검증이나 미사용 대비 품질 향상을 입증한 예시는 아닙니다.

</details>

## 요구사항에서 최종 리뷰까지

대표 스킬에 구현이나 버그 수정을 요청하면, 같은 에이전트가 테스트 후 변경 코드와 호출 경로를 다시 리뷰합니다. 이번 변경에서 발견한 결함은 수정·재검증하고, 남은 문제나 확인하지 못한 조건을 결과에 적습니다. 대표 스킬만 설치해도 이 흐름을 사용할 수 있습니다.

```mermaid
flowchart TD
    req["commerce-backend-expert<br/>요구사항을 인수 기준으로 구체화"] --> impl["해당 기준에 맞게 설계·구현"]
    impl --> test["commerce-validation<br/>정상·실패·동시 요청 검증"]
    impl -->|결제·환불 변경| review["commerce-review<br/>코드·PG 계약·거래 이력 대조"]
    test -->|기준별 기대값과 관찰값| final["최종 리뷰<br/>기준별 충족 여부와 출시 차단 사유"]
    review -->|확인된 결함과 미확인 조건| final
    req -->|합의한 인수 기준| final
```

<details>
<summary><b>예시: 재고 1개에 주문 A와 B가 동시에 들어오면?</b></summary>

즉시 차감 정책이고 두 주문이 각각 1개를 요청하며 다른 실패 요인이 없다고 가정합니다.

| 커밋 후 관찰 | 최종 리뷰 판정 |
|---|---|
| 한 건 성공, 한 건 품절. 잔량 0개이고 차감 1건이 성공 주문에 연결됨 | 재고 인수 기준 통과 |
| 두 건 모두 품절. 잔량 1개, 차감 0건 | 출시 차단. 가능한 주문이 거절됐고 성공 주문의 차감 귀속은 미검증 |
| A 성공, B 품절. 잔량 0개지만 차감이 B에 연결됨 | 출시 차단. 실패한 주문에 차감이 기록됨 |

첫 행은 두 연결을 사용하는 [PostgreSQL 통합 테스트](validation/runtime/src/test/java/validation/LastUnitTest.java)로 재현합니다. 아래 두 행은 최종 리뷰의 판단을 확인하는 [행동 평가 사례](benchmarks/scenarios.md#last-unit-evidence--동시-주문-출시-판정)입니다.

</details>

## 필요한 규칙만 읽습니다

대표 스킬 → 관련 파트 색인 → 필요한 규칙 순서로 읽습니다. 정확한 규칙 경로를 이미 알면 색인을 생략하고, 현재 맥락에 있는 문서는 중복 조회하지 않습니다. 76개 규칙을 매 요청에 넣지 않습니다.

| 파트 | 다루는 내용 | 규칙 |
|---|---|---:|
| [상품·주문·회원·배송](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/INDEX.md) | 가격·상태·혜택·권한·청약철회·운영 정합성 | 22 |
| [Java/Spring 구현](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/INDEX.md) | 트랜잭션·JPA·이벤트·배치·재시도 | 20 |
| [결제·환불](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/INDEX.md) | 승인·웹훅·미확정 결과·부분 환불·현금영수증·PG 연동 | 11 |
| [정산·지급](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/settlement/INDEX.md) | 기준일·명세·공제·보류·대사 | 9 |
| [재고·동시성](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/inventory/INDEX.md) | 즉시 차감·예약·멱등성·보상 | 8 |
| [쿠폰·프로모션](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/coupon/INDEX.md) | 유효성·발급 한도·할인 배부·복원 | 6 |

<details>
<summary>도메인별 규칙 수 분포 보기 (76개)</summary>

![도메인별 규칙 76개. 상품·주문·회원·배송 22개, Java/Spring 구현 20개, 결제·환불 11개, 정산·지급 9개, 재고·동시성 8개, 쿠폰·프로모션 6개.](docs/assets/rules-by-domain-light.ko.svg#gh-light-mode-only)
![도메인별 규칙 76개. 상품·주문·회원·배송 22개, Java/Spring 구현 20개, 결제·환불 11개, 정산·지급 9개, 재고·동시성 8개, 쿠폰·프로모션 6개.](docs/assets/rules-by-domain-dark.ko.svg#gh-dark-mode-only)

</details>

가이드는 한영으로 제공하지만 지식 문서는 한국어입니다. 일반 화면 스타일 수정이나 마케팅·판매 전략에는 이 스킬을 적용하지 않습니다.

## 어떤 언어를 지원하나요?

**Java/Spring 프로젝트에 가장 구체적인 지침이 있습니다.** 다른 언어에서도 주문·결제·재고의 업무 기준은 활용할 수 있습니다. 트랜잭션 경계나 재시도 동작은 해당 프로젝트의 라이브러리와 테스트로 확인하세요.

| 언어·스택 | 활용 예 | 저장소의 근거 |
|---|---|---|
| **Java · Spring/JPA** | 환불 저장 중 flush가 실패하면 어느 트랜잭션에서 다시 시도해야 할지 추적 | [Spring 규칙 20개](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/INDEX.md) · [실행한 통합 테스트](validation/runtime/src/test/java/validation/SpringBoundaryTest.java) |
| **JavaScript · Node.js** | 배송비 함수의 0원·경계값·구형 주문 처리와 환불 재전송 분기 확인 | [배송비·환불 함수 실행 결과](benchmarks/operations-2026-11-19.md) |
| **SQL · PostgreSQL** | 독립 연결 두 개로 재고를 경합시킨 뒤 성공 주문과 차감 이력을 대조 | [마지막 재고 통합 테스트](validation/runtime/src/test/java/validation/LastUnitTest.java) |
| **그 밖의 스택** | 예를 들어 Python이나 TypeScript에서는 주문 정책을 인수 기준으로 옮긴 뒤 기존 ORM·테스트 러너에서 검증 | [언어와 무관하게 쓸 수 있는 업무 규칙](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/INDEX.md) |

**요청은 팀에서 쓰는 언어로 적으세요.** 코드의 함수명과 상태값을 그대로 쓰고 원하는 결과를 구체적으로 주면 두 언어 모두 같은 업무를 지시할 수 있습니다.

| 요청 언어 | [환불 재전송 예제](benchmarks/fixtures/refund-replay.js)에 사용할 요청 |
|---|---|
| 한국어 | `reserve`에서 같은 키로 8,000원을 다시 요청하면 어떻게 돼? 잔액이 0원일 때 반환값과 원장 건수를 확인해줘. |
| English | In `reserve`, replay the same key for KRW 8,000 after the balance reaches zero. Check the return value and the number of ledger entries. |

## 어떻게 검증했나요?

| 검증 | 확인한 것 |
|---|---|
| [격리 런타임 검증](validation/runtime/README.md) | PostgreSQL·Redis·Spring/JPA에서 실패 경계 16개를 실제로 실행 |
| [공개 행동 평가](benchmarks/README.md) | 고정 합성 입력과 실제 스킬 내용으로 결제·환불·재고·정산 판단을 사례별 기준에 따라 채점 |
| [반복 비교](benchmarks/comparison-2026-10-26.md) | 같은 과제를 스킬 사용·미사용으로 48회 실행해 판정·시간·토큰 비교 |

모든 기록은 합성 입력 기준이며 실제 PG·DB 운영 동작이나 모든 업무의 정확성을 보장하지 않습니다.

<details>
<summary><b>결과를 판단할 때</b></summary>

[검증 기록 안내](validation/README.md)에서 설치·모델·합성 런타임 시험의 파일과 확인 범위를 찾을 수 있습니다.

규칙의 적용 조건·예외·근거 범위와 검토 상태를 함께 확인하세요. `active`는 사용 중이라는 뜻이며 정확성 인증이 아닙니다. `reviewLevel`은 검토 수준(`unreviewed`·`ai-reviewed`·`human-reviewed`)을 따로 표시합니다. `needs-review` 40개 중 40개는 AI 문서 검토를 기록했지만 실제 연동·사업 정책·법률·세무 검증이 남아 있고, 0개는 검토 기록이 없습니다. 사람 검토를 마친 규칙은 아직 없습니다. [규칙별 후속 검토·인증 없는 클라이언트 확인](validation/followup-review.md)을 참고하세요. `verifiedBy`·`lastReviewedAt`이 `not-recorded`이면 검토 기록이 없습니다.

격리 런타임 검증은 Lua 오류 복구 지침을 보완하는 데 쓰였습니다. 합성 사례이며 실제 PG·사업 정책·모델 적용 검증과 별도입니다. 공개 행동 평가는 설치 후 자동 선택을 입증하는 절차가 아닙니다.

48회 비교에서는 두 조건 모두 사전 기준 24/24를 충족해 일반 과제의 품질 차이는 측정되지 않았습니다. 스킬 사용 쪽의 쌍별 시간 차이 중앙값은 +2.5%, 총 입력 토큰은 +65.5%였습니다. 이때 발견한 정책 추정은 수정하고 별도 12회 회귀로 확인했습니다. 이후 [토큰 최적화](benchmarks/token-optimization-2026-10-26.md)로 해당 7사례의 총 입력을 35.4%, 비캐시 입력을 33.1% 줄였고, 리뷰 압축은 정책 표현이 모호한 답변 때문에 보류했습니다. 작은 표본이며 일반 품질·청구 비용 개선을 보장하지 않습니다. [검증 방법과 범위](CONTRIBUTING.ko.md#검증)

[플러그인 실용성 검토](validation/plugin-fit-review-2026-10-26.md)는 커머스 리뷰·규칙 재사용에 적합한 범위와 추가 효과가 미측정인 범위를 정리합니다. 처음에는 필요한 설계·리뷰 작업에서 스킬을 선택해 적용하고, 결과의 코드 근거·오탐·미확인 정책을 함께 확인하세요.

</details>

## 설치와 구성

### 스킬만 설치

[시작하기](#시작하기)의 명령에서 설치 도구가 적용할 AI 클라이언트를 묻습니다. 검증한 `skills@1.7.4` 설치 도구에는 Node.js 22.20 이상이 필요하며, 이 방식에는 세션 훅과 `commerce on/off/status` 제어가 포함되지 않습니다.

수동으로 옮길 때는 선택한 `plugins/commerce-backend-expert/skills/<스킬명>/` 폴더 전체를 라이선스·참고 문서와 함께 복사합니다. Markdown을 직접 읽는 데 Java·Node.js·별도 API 키는 필요하지 않습니다.

**0.5.0 이하에서 옮길 때:** 스킬은 `skills/`에서 `plugins/commerce-backend-expert/skills/`로 옮겨졌습니다. 마켓플레이스와 `npx skills add` 사용자는 평소처럼 업데이트하면 됩니다. 저장소의 `skills/` 경로를 직접 복사·참조했거나 OpenClaw `skills.load.extraDirs`에 `…/commerce-backend-expert/skills`를 적었다면 `…/commerce-backend-expert/plugins/commerce-backend-expert/skills`로 바꾸세요. [OpenClaw 설정 예시](.openclaw/skills.example.json)

### 플러그인으로 설치

세션 훅까지 포함하는 방법입니다.

Codex CLI:

```bash
codex plugin marketplace add https://github.com/dakcoh/commerce-backend-expert.git
codex plugin add commerce-backend-expert@commerce-context-mcp
```

Claude Code:

```bash
claude plugin marketplace add dakcoh/commerce-backend-expert
claude plugin install commerce-backend-expert@commerce-context-mcp
```

세션 훅에는 Node.js 24.22.1 LTS를 사용하세요. 새 대화에서 사용하며, Codex는 `/hooks`에서 정의를 검토·신뢰해야 실행합니다. Codex CLI 0.153.2와 Claude Code 2.1.114의 실제 훅 호출·재개·수동 압축은 로컬 모델 응답 대역으로 확인했습니다. 다른 클라이언트의 제한은 [검증 현황](CONTRIBUTING.ko.md#클라이언트-확인)에 기록합니다.

`@commerce-context-mcp`는 기존 설치와 업데이트를 위한 마켓플레이스 식별자입니다. 현재 플러그인은 MCP 서버를 실행하지 않으며, 과거 npm MCP 패키지와 설치 경로가 다릅니다.

<details>
<summary><b>클라이언트별 구성</b></summary>

공통 [plugin.json](plugins/commerce-backend-expert/plugin.json)과 아래 진입 설정은 모두 같은 `skills/`를 사용하며 지식을 복제하지 않습니다. 마켓플레이스는 저장소 전체가 아니라 [배포 폴더](plugins/commerce-backend-expert/README.md)만 설치하므로 테스트·평가 자료와 개발 의존성은 설치되지 않습니다. **형식·경로 검증과 실제 클라이언트 설치·활성화는 별도입니다.**

| 클라이언트 | 구성 |
|---|---|
| Codex | 공통 manifest의 OpenAI 설정과 [.codex-plugin/plugin.json](plugins/commerce-backend-expert/.codex-plugin/plugin.json)의 호환 설정: 스킬·세션 훅 등록 |
| Claude Code | [.claude-plugin/plugin.json](plugins/commerce-backend-expert/.claude-plugin/plugin.json)의 스킬·세션 훅 등록 |
| Cursor | [.cursor-plugin/plugin.json](plugins/commerce-backend-expert/.cursor-plugin/plugin.json)과 [선택 적용 규칙](plugins/commerce-backend-expert/.cursor/rules/commerce-backend.mdc) |
| OpenClaw | 공통 번들 또는 [외부 스킬 경로 설정 예시](.openclaw/skills.example.json). 예시의 절대경로를 바꿔 기존 설정에 병합하며, 이 파일 자체가 자동 적용되지는 않습니다. |

</details>

<details>
<summary><b>세션 훅 켜기·끄기</b></summary>

[세션 훅](plugins/commerce-backend-expert/hooks/session.json)은 시작·재개·대화 압축 후 짧은 작업 범위와 스킬 경로를 제공합니다. 76개 규칙을 한꺼번에 주입하지 않습니다. 훅이 실행되는 클라이언트에서는 다음을 일반 메시지로 입력합니다.

| 메시지 | 동작 |
|---|---|
| `commerce off` | 이 세션의 자동 커머스 지침 적용 중단 |
| `commerce on` | 자동 적용 재개 |
| `commerce status` | 현재 상태 확인 |

상태는 프로젝트·세션별로 분리하며 같은 세션의 재개·압축 후 유지합니다. off는 호스트의 스킬 목록을 제거하지 않으며 명시적으로 요청한 스킬 사용도 금지하지 않습니다.

Codex CLI 0.153.2(`/hooks` 검토·신뢰 후)와 Claude Code 2.1.114의 격리 프로필에서 두 훅의 실제 호출을 확인했습니다. 프로세스 재시작·재개와 실제 수동 압축 뒤 off가 유지됐고, 훅 문맥이 로컬 모델 응답 대역으로 보내는 다음 요청에 포함됐습니다. 클라이언트 연결 검증이며 AI의 실제 행동이나 모든 클라이언트의 훅을 검증한 결과는 아닙니다.

[Claude](hooks/claude.json)·[Cursor](hooks/cursor.json) 편집 훅은 **스킬 지식을 수정하는 개발자의 선택적 검사**이며 기본 등록하지 않습니다. 세션 훅과 별개이고 일반 사용자 프로젝트의 코드는 검사하지 않습니다. [개발 훅 설정](CONTRIBUTING.ko.md#선택적-개발-훅)

</details>

## 안전한가요?

스킬은 Markdown 지침이고, 플러그인이 실행하는 코드는 세션 훅 하나입니다. 세션 훅은 프롬프트·코드·대화 이력을 저장하거나 외부로 전송하지 않습니다. 켜기·끄기 상태만 클라이언트의 플러그인 데이터 폴더에 기록하며, 해당 경로가 없으면 OS 임시 폴더를 사용합니다. 대표·리뷰 스킬은 리뷰 요청을 코드 수정이나 운영 결제·환불 실행으로 확대하지 않고, 검증 스킬은 기존 테스트와 격리 환경을 사용하도록 명시했습니다.

<details>
<summary><b>기존 MCP 사용자</b></summary>

v0.3.0부터 **Markdown을 유일한 지식 원본으로 사용하는 구조**로 전환했습니다. 기존 YAML·Java MCP·Gradle·npm 런처와 JRE 다운로드 경로는 제거했습니다. 예전 MCP 설정으로 v0.3.0 이후 버전을 실행할 수 없습니다.

기존 공개 v0.2.2의 소스와 사용법은 [v0.2.2 태그](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2)에 보존합니다. 이미 게시한 npm/JAR와 태그는 유지합니다. 전환하려면 기존 MCP 등록을 해제하고 위 플러그인을 설치하세요. [v0.3.0 릴리스](https://github.com/dakcoh/commerce-backend-expert/releases/tag/v0.3.0)에서 소스 압축 파일과 변경·검증 범위를 확인할 수 있습니다.

</details>

---

현재 버전 **0.7.1** · [릴리스](https://github.com/dakcoh/commerce-backend-expert/releases) · [기여 안내](CONTRIBUTING.ko.md) · [MIT 라이선스](LICENSE)
