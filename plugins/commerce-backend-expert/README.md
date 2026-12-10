# Commerce Backend Expert 플러그인

Codex·Claude Code·Cursor 마켓플레이스가 설치하는 배포 폴더입니다. 스킬 3개와 세션 훅, 클라이언트별 manifest만 들어 있습니다.

| 경로 | 내용 |
|---|---|
| [skills/](skills/commerce-backend-expert/SKILL.md) | 대표 스킬, [리뷰 스킬](skills/commerce-review/SKILL.md), [검증 스킬](skills/commerce-validation/SKILL.md) |
| [hooks/session.js](hooks/session.js) | 세션 시작·재개·압축 후 짧은 작업 범위와 스킬 경로를 알려 주고 `commerce on/off/status`를 처리하는 세션 훅 |
| [hooks/session.json](hooks/session.json) · [hooks/session-claude.json](hooks/session-claude.json) | Codex·Claude Code용 훅 등록 |
| `plugin.json`, `.codex-plugin/`, `.claude-plugin/`, `.cursor-plugin/`, `.cursor/rules/` | 클라이언트별 manifest와 Cursor 규칙 |
| `package.json` | 훅 진입 파일을 CommonJS로 실행하도록 고정합니다. 의존성은 없습니다. |

세션 훅은 Node.js로 `hooks/session.js`를 실행합니다. 프롬프트·코드·대화 이력을 저장하거나 외부로 보내지 않고, 켜기·끄기 상태만 클라이언트의 플러그인 데이터 폴더(없으면 OS 임시 폴더)에 기록합니다.

설치 방법과 사용법은 저장소의 [README](../../README.md) · [English](../../README.en.md)를 참고하세요. 테스트·평가·검증 기록은 저장소 루트에 있으며 이 폴더에는 배포하지 않습니다.
