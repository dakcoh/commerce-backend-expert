# 기여 가이드

[English](CONTRIBUTING.md) · 한국어

규칙·검증 도구·클라이언트 설정을 수정하는 기여자를 위한 문서입니다. 스킬 사용법은 [README](README.md)를 참고하세요.

[검사 실행](#검증) · [수정할 파일](#수정-위치) · [지식 작성](#지식-작성-규칙) · [세션 훅](#세션-훅) · [편집 훅](#선택적-개발-훅) · [클라이언트 검증 현황](#클라이언트-확인) · [로컬 검증 스크립트](#로컬-검증-스크립트) · [검토 현황](#검토-현황)

## 검증

**개발 기준:** Node.js 24.22.1 LTS를 사용하며 [.nvmrc](.nvmrc)에 버전을 기록합니다. 처음에는 `npm ci --ignore-scripts`로 개발 검사 전용 YAML 파서를 설치합니다. JDK는 필요하지 않으며, 문서 스킬·세션 훅에는 이 의존성을 사용하지 않습니다.

수정 후 저장소 루트에서 두 명령을 실행합니다.

```bash
npm run check
npm test
```

| 명령 | 확인하는 내용 |
|---|---|
| `npm run check` | 필수 본문·메타데이터·검토 기록·근거·날짜, 색인·링크·앵커, 클라이언트 설정, 제거한 MCP 경로의 재등장, 품질 기준선([scripts/quality-baseline.json](scripts/quality-baseline.json)) |
| `npm test` | 가이드 삭제·잘못된 메타데이터·경로 이탈·색인 손상·훅 동작 등의 경계·회귀 사례, 한영 문서 구조 일치, Node.js 버전 정책 |

두 명령은 LLM API나 외부 서비스를 호출하지 않습니다. 형식 검사 통과가 지침의 정확성이나 실제 DB·PG 동작을 보장하지는 않습니다.

[CI](.github/workflows/ci.yml)는 Ubuntu·Windows에서 Node.js 24.22.1과 보안 패치가 적용된 Node.js 22.23.4로, macOS에서는 대기 시간을 줄이려고 Node.js 24.22.1로만 같은 검사를 실행해 호환성을 확인하도록 구성되어 있습니다. PR은 PR 이벤트로 한 번만 실행하고, 푸시 실행은 master에만 합니다. 로컬 통과와 원격 CI 완료를 구분해 기록합니다. `package.json`의 `engines` 최저 버전은 CI의 가장 낮은 Node.js 버전과 같게 유지하며, 테스트가 이 일치를 확인합니다.

<details>
<summary>추가 검증: AI 행동</summary>

**AI 행동 평가:** [공개 실행 방법과 결과](benchmarks/README.md), [합성 개발 사례](benchmarks/scenarios.md)의 입력과 판정 기준을 사용합니다. 실제 읽은 문서와 해시, 최종 답변·diff, 실행한 테스트·결과, 미확인 조건을 기록합니다. 답변에 규칙 ID가 있다는 이유만으로 문서 적용을 합격 처리하지 않습니다.

</details>

## 수정 위치

배포 대상은 [plugins/commerce-backend-expert/](plugins/commerce-backend-expert/README.md) 폴더이며 마켓플레이스와 `npx skills add`가 이 폴더만 설치합니다. 테스트·평가·검증 자료와 개발 의존성은 저장소 루트에 둡니다. 검사기는 배포 폴더에 런타임 파일 외의 파일, lockfile·의존성, 256KiB를 넘는 파일이 들어오면 실패합니다.

지식 원본은 `plugins/commerce-backend-expert/skills/commerce-backend-expert/`의 Markdown입니다. 대표 스킬·파트 색인 6개·규칙 76개를 관리합니다. 리뷰 스킬은 독립적으로 동작하고, 대표 스킬이 함께 제공될 때만 상세 규칙을 선택합니다. 그래서 리뷰 스킬은 청약철회·현금영수증·에스크로·카카오페이의 핵심 수치를 직접 요약합니다. 규칙의 기한·비율·금액·오류 코드를 바꾸면 리뷰 스킬 요약도 함께 고치세요. 요약의 수치가 해당 규칙에 없으면 검사기가 실패합니다.

| 바꾸려는 내용 | 수정 위치 |
|---|---|
| 공통 판단·개발 절차 | [SKILL.md](plugins/commerce-backend-expert/skills/commerce-backend-expert/SKILL.md) |
| 결제·환불 리뷰 절차 | [commerce-review](plugins/commerce-backend-expert/skills/commerce-review/SKILL.md) |
| 웹 서비스 검증 절차 | [commerce-validation](plugins/commerce-backend-expert/skills/commerce-validation/SKILL.md) |
| 개별 규칙과 파트별 탐색 | `plugins/commerce-backend-expert/skills/commerce-backend-expert/references/<파트>/<ID>.md`와 같은 폴더의 `INDEX.md` |
| 문서 검사와 동작별 회귀 테스트 | [검사기](scripts/validate-skills.js), [tests/](tests/README.md) |
| AI 행동 평가의 입력·판정 기준 | [benchmarks/scenarios.md](benchmarks/scenarios.md) |
| 실제 모델 적용의 입력·실행·공개 기록 | [benchmarks/](benchmarks/README.md) |
| 플러그인 메타데이터·클라이언트 진입 설정 | [plugin.json](plugins/commerce-backend-expert/plugin.json), `.<client>-plugin/plugin.json` |
| 선택적 라우팅·외부 스킬 경로 | [.cursor/rules/](plugins/commerce-backend-expert/.cursor/rules/), [.openclaw/](.openclaw/) |
| 지식 편집 후 자동 검사 | [hooks/](hooks/) — 아래의 [설정 절차](#선택적-개발-훅) 참고 |
| 사용자 세션의 지침·켜기·끄기 | [hooks/session.js](plugins/commerce-backend-expert/hooks/session.js), 등록 설정([Codex](plugins/commerce-backend-expert/hooks/session.json)·[Claude Code](plugins/commerce-backend-expert/hooks/session-claude.json)) |
| 로컬 설치·갱신·제거 시험 | [scripts/smoke-plugin.js](scripts/smoke-plugin.js) |
| 로컬 모델 응답으로 실제 Claude 훅 수명주기 확인 | [scripts/smoke-claude-hooks.js](scripts/smoke-claude-hooks.js) |
| 선택적 DB·Redis·Spring 검증과 Cursor 인증 경계 | [격리 실행 기록](validation/runtime/README.md), [실행기](scripts/smoke-runtime.ps1), [Cursor probe](scripts/probe-cursor.js) |
| CI 실행 환경 | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| 개발 스크립트의 CommonJS 범위·YAML 파서 | [package.json](package.json) — 비공개·개발 검사 의존성만 포함 |

공통 지침을 파트마다 복제하지 않습니다. 입력·절차·성공 기준이 다른 독립 업무가 확인될 때 스킬을 나눕니다. Java 서버나 YAML 지식을 다시 병행 관리하지 않습니다.

## 지식 작성 규칙

### 수정 순서

1. 해당 규칙의 적용 조건·제외 조건·전제부터 확인하고 지침·실패와 복구·체크리스트를 함께 수정합니다.
2. 규칙 ID와 파일명을 유지하고 파트 색인·관련 규칙 링크를 맞춥니다. 규칙을 추가·삭제하면 테스트의 카탈로그 수도 확인합니다.
3. 근거와 검토 상태를 사실에 맞게 기록하고 [검사 명령](#검증)을 실행합니다.

### 본문 형식

아래는 문서 형식별 필수 본문입니다. 제목·적용 조건·체크리스트·근거 등 공통 필드도 유지해야 합니다.

SKILL.md frontmatter는 실제 YAML로 검사합니다. `name`·`description`은 문자열이며 `license`·`compatibility`·`allowed-tools`와 문자열 맵인 `metadata`를 허용합니다. `metadata.tags`는 쉼표로 구분한 문자열로 기록합니다. 스킬을 단독 배포할 때의 고지를 위해 각 스킬의 LICENSE를 루트 라이선스와 함께 유지합니다.

| 문서 형식 | 필수 본문 제목 |
|---|---|
| `commerce` 규칙 | `업무 맥락`, `반드시 지켜야 할 원칙`, `권장 흐름`, `기술 구현 참고`, `실패 시나리오` |
| `spring-commerce` 규칙 | `업무 맥락`, `Java Spring 구현 가이드`, `피해야 할 패턴` |
| 나머지 일반 규칙 | `구현 가이드`, `피해야 할 패턴` |
| `category: checklist` 전용 문서 | `검토 체크리스트`로 구성하며 위의 일반 가이드는 요구하지 않음 |

- 필수 본문이 없거나 비어 있으면 검사에 실패합니다. 환불 가이드 전체 삭제도 저장소 검사와 편집 훅에서 차단합니다.
- `##` 제목은 검증기가 필드를 구분하는 기준입니다. `구현 가이드`·`전제`·체크리스트 등 목록 절에는 항목과 두 칸 들여쓰기를 사용하며 소제목을 넣지 않습니다. `업무 맥락`·독립적인 `판단 근거` 등 자유 텍스트 절에서만 `###` 이하 소제목을 사용할 수 있습니다.
- `판단 근거`는 요약·업무 맥락과 다른 설명이 있을 때만 둡니다. 생략하면 검사기는 업무 맥락 또는 요약으로 비교 필드를 복원하므로 같은 문장을 복제하지 않습니다.
- `관련 규칙`을 두면 `검토 체크리스트` 다음, `출처` 앞에 두고 같은 스킬 안의 상대 경로(`../파트/규칙ID.md`)로 링크합니다.
- `출처` 안에서는 각 `###` 제목 아래의 근거 필드 구조를 유지합니다.
- `적용 조건`·`전제`·`적용하지 않는 조건` 절을 모두 유지합니다. 전제는 비워두지 않습니다. 예외가 없으면 `적용하지 않는 조건`의 본문만 비워 두어, 의도적인 빈 값과 절 삭제를 구분합니다.

### 근거와 검토 상태

- `status`, `severity`, `reviewLevel`, `evidenceLevel`, `owner`를 실제 상태에 맞게 기록합니다.
- `reviewLevel`은 `unreviewed`·`ai-reviewed`·`human-reviewed` 중 하나입니다. 검토 기록(`verifiedBy`)이 없으면 `unreviewed`이고, 검토자 이름에 AI·Codex·Claude·GPT가 들어가면 `human-reviewed`로 기록할 수 없습니다.
- `severity`는 규칙을 어겼을 때 금액·재고 수량·법정 의무에 직접 오류가 생기고 사후 복구가 어려우면 `high` 이상입니다. 검토 기록이 없는 `high`·`critical` 규칙은 `active`로 둘 수 없습니다.
- `verifiedBy`, `lastReviewedAt`, `changeNote`는 실제 검토에 근거해 기록합니다. 임의로 `not-recorded`를 채우거나 `needs-review`를 해제하지 않습니다. `active`도 정확성 인증은 아닙니다.
- 공식 근거는 실제 확인한 주소·적용 범위·기준일을 남깁니다. 특정 PG 계약이나 회사 정책을 공통 정답으로 가정하지 않습니다.
- 법령은 조·항 단위로 인용하고 `sourceVersion`에 법령 번호와 시행일을 적습니다. 원문을 읽지 않은 조항은 `note`에 확인하지 않았다고 적고 지침에 쓰지 않습니다. 블로그·뉴스만으로 근거를 삼지 않습니다.
- 품질 검사(비적용 조건 누락, 상투적 적용 조건·전제, 삭제된 경로 출처, 외부 근거 없음, 검색 표현 없음)는 [scripts/quality-baseline.json](scripts/quality-baseline.json)에 올린 기존 규칙만 경고로 허용합니다. 새 결함은 실패하고, 해결된 결함을 기준선에 남겨도 실패합니다.
- 회사 고유 자료·고객 정보·실제 키를 넣지 않습니다.

## 세션 훅

두 클라이언트 모두 `SessionStart`·`UserPromptSubmit`을 등록합니다. Codex manifest는 [session.json](plugins/commerce-backend-expert/hooks/session.json)을, Claude Code manifest는 [session-claude.json](plugins/commerce-backend-expert/hooks/session-claude.json)을 씁니다. Anthropic 플러그인 디렉터리는 훅 명령에 인라인 프로그램을 허용하지 않으므로, Claude Code 쪽은 `${CLAUDE_PLUGIN_ROOT}`의 진입 파일을 직접 실행합니다. 훅에는 Node.js 24.22.1 LTS를 사용하며 문서 스킬만 사용하는 경로는 별도로 유지합니다. Codex는 훅 정의를 사용자가 검토·신뢰해야 실행합니다. 설치만으로 신뢰를 설정하지 않습니다.

Codex CLI 0.153.2에서는 루트 manifest에 Agent Plugins `$schema`가 있으면 번들 훅 목록이 비어 있는 현상을 재현했습니다. 같은 패키지에서 이 필드만 제외하면 두 세션 훅이 발견됩니다. 호환성을 위해 현재 루트 manifest에서 `$schema`를 생략하며, OpenAI 설정과 클라이언트별 진입 설정은 유지합니다. 버전별 실측 없이 이 필드를 다시 추가하지 않습니다.

상태 제어는 일반 메시지 `commerce on`·`commerce off`·`commerce status`와 정확히 일치할 때만 처리합니다. 상태 키는 프로젝트 경로와 세션 ID의 해시이며 파일에는 불리언만 저장합니다. 시작 때는 스킬 경로와 짧은 범위만 제공하고, 보통 요청에는 같은 지침을 반복 출력하지 않습니다.

직접 실행·프로토콜 테스트는 정상 입력, 격리된 상태, 재개·압축 후 유지, 손상된 상태, 64KiB 입력 제한과 끝나지 않는 입력의 종료를 확인합니다. 입력 대기는 2초, 클라이언트 등록 제한시간은 5초이며 오류는 경고만 남깁니다. 이 테스트를 실제 클라이언트의 훅 호출 확인으로 대신하지 않습니다.

## 선택적 개발 훅

스킬 지식을 편집할 때 자동 검사를 원하는 경우에만 설정합니다. 위 세션 훅과 별개이며, 기본 manifest에는 편집 검사를 등록하지 않습니다.

1. [Claude 템플릿](hooks/claude.json) 또는 [Cursor 템플릿](hooks/cursor.json)을 선택합니다.
2. 명령의 `${CLAUDE_PLUGIN_ROOT}` 또는 `${CURSOR_PLUGIN_ROOT}`를 이 저장소의 절대경로로 바꿉니다. Node.js 24.22.1 LTS를 사용합니다.
3. 해당 클라이언트의 프로젝트·사용자 훅 설정에 이벤트를 병합합니다. 기존 설정 전체를 덮어쓰지 않습니다.

검사 범위는 `plugins/commerce-backend-expert/skills/` 안의 Markdown 편집입니다. 배포 스킬과 공유 규칙을 함께 검사합니다. 외부 프로젝트 파일은 건너뛰며 파일·설정 변경, 네트워크 호출, 자동 프롬프트 주입을 하지 않습니다. 입력은 64KiB로 제한하고 정상 실행은 아무것도 출력하지 않습니다. OpenClaw에는 이 두 클라이언트의 훅을 연결하지 않습니다.

## 클라이언트 확인

**갱신 기준일: 2026-10-26.** 설정 형식 검사, 클라이언트 활성 상태, 모델 문서 적용을 구분합니다. [0.3.1 생명주기 검증](validation/0.3.1.md)과 최신 [문서 적용·모델 제약](validation/model-application.md)을 구별하며 이전 모델 평가는 2026-10-23 기록입니다.

| 환경 | 확인한 범위 | 미확인·제한 |
|---|---|---|
| Codex CLI 0.153.2 | 런타임 파일 89개와 캐시 일치, 기존 marketplace ID로 실제 v0.3.0 → 0.3.1 갱신, 같은 버전·시험용 버전 갱신, 제거. 격리 프로필의 `/hooks` 검토·신뢰 후 두 훅 호출, 프로세스 재시작·재개와 실제 압축 뒤 off 유지, 로컬 응답 대역에 문맥 전달 | 결정적인 로컬 모델 응답 대역을 사용했으며 실제 추론 검증은 아님. 자동 압축·다른 클라이언트 버전은 미검증 |
| Codex app-server + 읽기 전용 파일 도구 | 스킬을 명시하지 않은 환불·웹훅 리뷰에서 실제 스킬·규칙 조회, CSS 요청에서 커머스 문서 미조회 | 합성 사례 3개·각 1회. 기본 CLI 도구 환경·실제 DB/PG 검증이나 미사용 대비 품질 향상 증거는 아님 |
| Claude Code 2.1.114 | 배포 훅만 사용하고 스킬 2개 발견. 격리 CLI 검사 12개로 시작·off/status/on·인용/부정문·프로세스 재시작/재개·실제 `/compact`·새 세션/프로젝트·localhost Messages 응답 대역에 문맥 전달 확인 | `--plugin-dir`로 로딩했으며 마켓플레이스 설치는 별도. 실제 모델의 문서 적용·자동 압축·다른 버전은 미검증 |
| OpenClaw 2026.10.6·2026.10.7·Node 24.22.1 | extraDirs·번들 발견/제거, 실제 로컬 추론과 일부 스킬 조회. 최신 [본문 대조·출력 검사](validation/openclaw-model-2026-10-26.md) | 시험한 로컬 구성은 문서 적용 실패. native ok·오류 0건으로 본문 조회를 입증하지 않음. 외부 클라이언트용 세션 훅은 실행하지 않음 |
| Cursor CLI 2026.10.22-27dcf5f | 인증된 `--plugin-dir`의 대표·리뷰 각각/동시 실행과 실제 스킬·규칙 조회. CSS는 커머스 문서 미조회·두 값만 변경 | Auto의 실제 백엔드 비공개·사례별 1회. CLI 범위이며 IDE GUI/마켓플레이스·세션 제어·일반적 품질 인증은 아님 |
| 선택적 훅 | 로컬 검사기·회귀 테스트 | 클라이언트에 등록한 훅 실행 미검증 |
| 개별 스킬 설치 | `skills@1.7.4`·Node 24에서 대표·리뷰 각각 및 동시 로컬 설치 후 참조 확인. 리뷰 단독 설치는 형제 폴더를 요구하지 않음 | 설치 검사는 모델·세션 훅을 실행하지 않음 |
| 명시적 스킬 적용 평가 (2026-10-23 소스) | 당시 스킬 본문을 제공한 환불·정상 웹훅·동기 웹훅·watchdog·CSS 5개 사례의 답변·해시·조회를 [공개](benchmarks/README.md) | 각 1회·같은 Codex 세션의 답변 검토. 자동 발견·미사용 대조군·운영 검증과 별개이며 후속 규칙 수정 후 재실행하지 않음 |
| 스킬 사용/미사용 비교 (2026-10-26) | [고정 모델 48회·수정 후 별도 12회](benchmarks/comparison-2026-10-26.md), 입력·답변·실제 조회·시간·토큰·판정 공개 | 명시적 스킬 제공의 합성 비교. 일반 품질·속도·비용 개선은 입증하지 못했으며 의미 채점은 구현 AI가 수행 |

플러그인 설치 시험은 별도의 `CODEX_HOME`과 작업 폴더에서 수행했으며 평소 사용자 설정은 변경하지 않았습니다. 런타임 시험용 패키지는 manifest·라이선스·모듈 범위 설정·라우팅 규칙·스킬·세션 훅만 포함했습니다. 버전 갱신 검사는 시험용 복사본에서 수행했습니다. 명시적 스킬 평가는 기존 인증을 CLI를 통해 사용하며 프로세스 안에서 평가용 지침·설정을 지정합니다. 배포 소스에는 한영 문서·마켓플레이스·개발 검사 도구도 포함합니다. 위 결과를 모든 클라이언트의 훅 실행 검증으로 확대하지 않습니다.

<details>
<summary>클라이언트 수동 검증 절차와 형식 기준</summary>

1. [공식 구조](https://developers.openai.com/plugins/build/plugins)에 맞춘 시험용 로컬 마켓플레이스를 만들고 새 프로필을 준비합니다.
2. 격리한 Codex CLI에서 `plugin marketplace add` → `plugin list --available` → `plugin add` → `plugin list` 순서로 설치·활성 상태를 확인합니다.
3. 캐시와 소스를 비교하고 시험용 파일을 수정해 재설치합니다. 같은 버전 소스 갱신과 다른 버전 업데이트는 별도 항목으로 확인합니다.
4. 스킬을 명시하지 않은 커머스 요청과 무관한 화면 작업으로 자동 선택·비선택을 확인합니다. 실제 문서 조회와 결과를 기록합니다.
5. `plugin remove` 후 설치 목록·캐시를 확인하고 `plugin marketplace remove`를 실행합니다. 사용하는 클라이언트 훅도 별도로 확인합니다.

Codex 설치 명령은 모델의 자동 선택을 검증하지 않습니다. Claude·Cursor·OpenClaw도 각 클라이언트의 새 프로필·설정에서 확인해야 합니다.

형식 기준으로 사용한 공식 문서:

- [Codex 플러그인](https://developers.openai.com/plugins/build/plugins)
- [Claude 플러그인](https://code.claude.com/docs/en/plugins-reference)
- [Cursor 플러그인](https://prod.cursor.com/docs/reference/plugins)·[훅](https://prod.cursor.com/docs/hooks)
- [OpenClaw 번들](https://docs.openclaw.ai/plugins/bundles)·[스킬 경로](https://docs.openclaw.ai/tools/skills)

</details>

## 로컬 검증 스크립트

설치·훅·클라이언트 확인을 로컬에서 반복하는 스크립트입니다. 모두 CI에서는 실행하지 않습니다.

로컬 설치 시험은 모델·인증 정보 없이 재현할 수 있습니다. 결과는 무시되는 `output/plugin-smoke-*`에 남습니다.

```bash
node scripts/smoke-plugin.js /absolute/path/to/codex
# 정확한 로컬 릴리스 태그에서의 갱신도 확인 (Git·tar 필요):
node scripts/smoke-plugin.js /absolute/path/to/codex v0.3.1
```

Windows에서는 첫 번째 인자에 `codex.exe`의 실제 경로를 전달합니다. 선택적인 두 번째 인자는 로컬 Git 기준 버전입니다. 설치·파일 목록과 내용 일치·갱신·제거를 확인하며 모델이나 훅을 실행하지 않습니다.

기준 버전은 접근 가능한 Git 체크아웃의 루트에서 추출합니다. 소스 ZIP을 체크아웃 하위 폴더에 풀어 실행하는 경우에도 기준 버전의 전체 파일을 사용합니다. 공개용 ZIP을 직접 만들 때는 `git -c core.autocrlf=false -c core.eol=lf archive --format=zip --output=source.zip HEAD`로 개행을 고정하고 Git 원본과 파일별 바이트를 비교합니다.

Claude Code 실행 파일이 있으면 실제 훅 검사를 별도로 반복할 수 있습니다.

```bash
node scripts/smoke-claude-hooks.js /absolute/path/to/claude
```

새 설정 폴더와 플러그인 복사본을 사용하고 모델 도구를 끈 뒤, 임시 키로 localhost의 고정 Messages 응답 대역에 요청합니다. 인증 정보를 복사하거나 원격 모델을 호출하지 않습니다. 실제 훅 응답·압축 경계·전달 문맥을 assert로 검사하며 증거는 무시되는 `output/claude-hooks-*`에 남습니다. 기본 오프라인 테스트와 별도이며 Claude Code 2.1.114의 훅 이벤트 출력을 사용합니다. 클라이언트 실행 파일은 자동 설치하지 않습니다.

OpenClaw 설치·발견은 로그인·모델 호출 없이 별도로 반복할 수 있습니다. 이미 설치된 클라이언트의 `openclaw.mjs` 경로를 전달합니다.

```bash
node scripts/smoke-openclaw.js /absolute/path/to/openclaw/openclaw.mjs
```

새 상태·설정·작업 폴더에서 extraDirs 개별/동시 설치와 번들 링크 설치·제거를 검사하고 `output/openclaw-discovery-*`에 기록합니다. 번들은 시험용 복사본을 사용하며 `--force --accept-capabilities`는 이 로컬 소스를 검토한 뒤 주는 클라이언트의 기본 설치 동의입니다. 게이트웨이·모델·세션 훅을 실행하지 않으며 평소 설정을 변경하지 않습니다. 검증한 OpenClaw 버전 자체는 Node 24.22.1 이상을 요구하므로 저장소의 Node 22 검사와 구분합니다.

실제 로컬 파일 읽기·원문 보존은 별도 [probe](scripts/probe-openclaw-model.js)로 검사합니다. 이미 실행한 loopback Ollama와 설치된 모델을 사용하며, 스킬 없이 제어 파일을 읽은 뒤 두 스킬을 제공한 임시 HTML 파일의 두 CSS 값만 `edit`로 수정합니다. 결과 파일 전체와 실제 native 도구 경로를 검사하며 사용자 프로젝트 파일은 수정하지 않습니다. 각 모델 작업의 제한 시간은 120초이고 제어 시험 실패 시 후속 추론을 중단합니다. Node.js 24.22.1 이상과 OpenClaw 2026.10.7의 세션 DB 형식을 사용합니다. [관찰한 실패·수정과 판정 범위](validation/openclaw-model-2026-10-26.md)를 함께 확인하세요.

```bash
node scripts/probe-openclaw-model.js /path/to/openclaw/openclaw.mjs http://127.0.0.1:11434 qwen3-coder:30b 0 off
```

세션 훅의 로컬 실행 비용은 `npm run benchmark:hooks`로 30회씩 측정합니다. 실제 등록 명령과 빈 Node stdin 처리를 비교하며 모델·클라이언트 대기는 측정하지 않습니다. [수치·원시 기록](benchmarks/comparison-2026-10-26.md#세션-훅의-로컬-실행-비용)을 참고하세요.

## 릴리스

릴리스는 필요할 때만 만듭니다. 버전을 올리는 PR이 master에 병합되면 마켓플레이스 사용자에게 업데이트가 배포되고, 태그와 GitHub 릴리스는 별도로 만듭니다.

1. 버전 변경 PR에서 `plugins/commerce-backend-expert/` 아래 manifest 4개와 README 하단 버전을 올리고, 릴리스 노트를 [docs/releases/](docs/releases/)`v<버전>.md`에 추가합니다. 테스트가 현재 버전의 노트 파일을 확인합니다.
2. PR이 병합되면 병합 커밋을 가리키는 `release/v<버전>` 브랜치를 푸시합니다.
3. [릴리스 워크플로](.github/workflows/publish-release.yml)가 버전·브랜치·노트를 확인하고 `npm run check`·`npm test`를 실행한 뒤 태그와 릴리스를 만들고 소스 ZIP과 `SHA256SUMS.txt`를 첨부합니다. 끝나면 `release/` 브랜치를 지웁니다.

master에 없는 커밋, 이미 있는 태그, 버전과 다른 브랜치 이름이면 워크플로가 실패합니다. 저장소 설정에서 Actions가 쓰기 권한을 막고 있으면 **Settings → Actions → General → Workflow permissions**를 확인합니다.

## 검토 현황

규칙 76개 중 사람 검토(`human-reviewed`)를 마친 규칙은 없습니다. `needs-review` 40개 가운데 40개는 아래 AI 문서 검토를 기록했고, 0개는 검토 기록이 없습니다. 남은 검토는 [남은 작업](#남은-작업과-이전-기록)에서 추적합니다.

2026-10-24 당시 고위험 규칙이던 19개는 모두 공식 문서의 근거 범위와 적용·실패 조건을 대조하고 AI 문서 검토를 기록했습니다. PG·Redis·DB 운영 동작과 개별 세무·개인정보 판단은 확인하지 않았으므로 이 19개는 `needs-review`를 유지합니다. 이후 고위험으로 올리거나 새로 추가한 21개는 2026-12-11에 AI 문서 검토를 기록했고, 9개 규칙의 본문·체크리스트를 고쳤습니다. 실제 PG 계약·개별 셀러 계약·법률·세무 판단은 확인하지 않았으므로 이 21개도 `needs-review`를 유지합니다. 수정 내용·규칙별 미확인 조건·클라이언트 결과는 [후속 검토 기록](validation/followup-review.md)에 남겼습니다. 2026-10-23 모델 평가는 이번 규칙 변경 후 재실행한 결과가 아닙니다.

이후 PostgreSQL 16.15·Redis 7.0.15·Spring/JPA의 [합성 런타임 사례 15개](validation/runtime/README.md)를 실제 실행했습니다. Lua 오류 전 쓰기가 남는 반례를 쿠폰 지침·체크리스트에 반영했습니다. 당시 기본 테스트 37개 및 운영 검증과 별도이며 JDK·Gradle·WSL은 이 선택적 시험에만 필요합니다. 실제 PG·운영 failover·사업 정책 승인은 미확인입니다. 모델 적용은 위의 별도 결과와 실패 범위를 따릅니다.

## 남은 작업과 이전 기록

- 자동 압축·다른 Codex/Claude 버전·Cursor IDE/마켓플레이스를 별도로 확인하고, [#22](https://github.com/dakcoh/commerce-backend-expert/issues/22)의 OpenClaw 로컬 모델 도구 호출·지침 준수 실패를 해결합니다.
- 독립 채점·새 업무·자동 선택을 포함한 평가로 범위를 넓힙니다. [현재 반복 비교](benchmarks/comparison-2026-10-26.md)를 일반적인 품질·토큰 개선으로 확대하지 않습니다.
- AI 문서 검토를 마친 `needs-review` 규칙 19개에 기록한 실제 PG·DB·Redis·사업 정책의 미확인 조건은 [#23](https://github.com/dakcoh/commerce-backend-expert/issues/23)에서 운영 도입 전 검증으로 추적합니다.
- 2026-12-10에 `high`로 올린 규칙 15개와 새 규칙 6개(청약철회, 현금영수증, 빌링키, 에스크로, 카카오페이 온라인 결제, 운영 런북)는 2026-12-11 AI 문서 검토만 기록한 `needs-review`입니다. 이 중 6개(할인 배부, 정산 명세, 판매 가능 재고 조회, 사가, 트랜잭션 경계, 스케줄러·배치)는 #31 재분류로 올렸고, 이벤트 아웃박스·페이지네이션·멱등 POST·인덱스·격리 수준 규칙은 금액·재고 불변식을 별도 고위험 규칙이 다루므로 `medium`을 유지합니다. 사람 검토는 [#31](https://github.com/dakcoh/commerce-backend-expert/issues/31)에서 추적합니다.
- 프로젝트 지침만 있던 규칙 22개에 법령정보센터 조문과 Microsoft·AWS 아키텍처 문서 등 1차 출처를 붙였습니다. 출처마다 원문에서 확인한 범위와 확인하지 않은 조건을 note에 적었으며, 출처를 붙인 것은 사람 검토를 대신하지 않습니다. 이제 외부 근거 없이 규칙을 추가하면 품질 검사(`noExternalEvidence`)가 실패합니다.

[#15](https://github.com/dakcoh/commerce-backend-expert/issues/15)의 설치·발견/Cursor 적용과 [#18](https://github.com/dakcoh/commerce-backend-expert/issues/18)의 공개 계약·합성 정책 검증은 완료 범위로 정리했습니다. 후속으로 옮긴 실패·미확인 조건은 해결됐다는 의미가 아닙니다.

<details>
<summary>기존 합성 평가와 v0.2.2 전환 배경</summary>

**이전 로컬 평가:** 이관 당시 구현·리팩터링 등 7개 업무를 확인한 기록이 있으나 실행 자료가 공개돼 있지 않아 현재 재현 가능한 합격 수치로 집계하지 않습니다. 현재 공개 입력·실행 도구·결과는 [행동 평가](benchmarks/README.md)에서 확인합니다.

**MCP 전환:** v0.3.0에서 YAML 6개, Java MCP와 테스트, Gradle, npm 런처·JRE 준비, JAR/npm 게시 워크플로를 제거했습니다. 기존 v0.2.2는 [태그](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2)에 보존했습니다. 임시 소스 백업·빌드 산출물은 정리했으며, 기존 MCP 실행·빌드는 해당 버전에서 확인합니다. v0.3.0 이후 버전은 예전 MCP 설정과 호환되지 않습니다.

**과거 출처 경로:** 규칙의 "프로젝트 관리 지식 — v0.2.2 이관 출처"는 v0.2.2 태그의 YAML 파일을 가리킵니다. 현재 파일이나 런타임 의존성이 아니며 독립적인 외부 근거도 아닙니다. 전체 목록은 [당시 지식 소스](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2/src/main/resources/knowledge)에서 확인합니다.

</details>

MCP 등록·Java 런타임 다운로드를 다시 추가하거나 스킬 때문에 사용자 프로젝트를 Java 21로 바꾸지 않습니다. 회사 고유 프로세스·다국가 지식·유료화·비공개 저장소 전환은 현재 범위에 포함하지 않습니다. 커밋·푸시·게시·사용자 환경 설치는 해당 요청 범위에서 진행합니다.
