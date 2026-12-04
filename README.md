# Storage Fieldnotes

Ceph와 Lustre를 다루는 주니어 엔지니어를 위한 일일 스토리지 학습 사이트입니다. 첫 수업은 BlueStore 할당 단위를 다룹니다. 각 수업에는 핵심 개념, 실무 예제, 해설이 있는 퀴즈 5~10문항이 들어갑니다.

## 로컬에서 확인

Node.js 22 이상과 pnpm 12.21.0이 필요합니다. 아래 명령을 실행한 뒤 `dist/index.html`을 브라우저에서 열면 됩니다.

```sh
pnpm install
pnpm test
pnpm build
```

`pnpm install`은 로컬 Git 저장소에 Lefthook을 설치합니다. 커밋할 때 Prettier가 스테이징된 파일만 정리하고 변경 사항을 다시 스테이징합니다. 전체 저장소를 정리하려면 `pnpm format`을 실행합니다.

날짜는 서울 시간 기준으로 작성합니다. 수업마다 같은 날짜로 두 파일을 추가합니다.

- [2026-11-24.md](lessons/2026-11-24.md)는 제목, 주제, 요약을 YAML 머리말에 담습니다. 본문에는 Markdown으로 개념, 실무 예제, 출처를 작성합니다. `## In practice`를 추가하면 상단에 예제로 이동하는 링크가 생깁니다.
- [2026-11-24.quiz.json](lessons/2026-11-24.quiz.json)은 퀴즈 배열입니다. 각 문항에 `prompt`, `choices`, `answer`, `explanation`이 들어갑니다. 정답 인덱스는 0부터 시작합니다.

표, 목록, 코드 블록, 이미지 링크를 사용할 수 있습니다. 순서를 보여 주려면 `flow` 코드 블록에 짧은 단계 2~6개를 한 줄씩 적습니다. 빌드는 퀴즈 분량과 파일 짝을 검증합니다. 홈에는 가장 최근 수업을 표시하고, 날짜별 페이지는 아카이브에서 열 수 있습니다.

정적 그림은 [RDMA 수업](lessons/2026-12-04.md)처럼 `svg` 코드 블록으로 추가할 수 있습니다. 여는 줄에 `svg`와 대체 텍스트(1~200자)를 적고, 본문에 `viewBox="0 0 너비 높이"`를 가진 `<svg>` 하나를 넣습니다. `rect`, `circle`, `line`, `polyline`, `polygon`, `text`만 직접 자식으로 사용할 수 있습니다. 빌드는 [허용된 속성](src/svg.js)만 검증해 이미지로 변환합니다. HTML, 스크립트, CSS, 외부 참조는 지원하지 않습니다.

## GitHub Pages 배포

1. 첫 커밋을 GitHub 저장소의 `main`에 푸시합니다.
2. GitHub 저장소의 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택합니다.
3. 첫 푸시 전에 Pages를 설정하지 않았다면 **Actions → Publish study site → Run workflow**에서 `main`을 선택해 한 번 실행합니다. 이후 `main`에 푸시하면 테스트, 빌드, 배포가 자동으로 실행됩니다.

[GitHub Pages 게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 일일 수업 자동화

[Generate daily lesson](.github/workflows/daily-lesson.yml)은 매일 오전 8시(서울 시간)에 GitHub 호스팅 러너에서 실행됩니다. Codex가 수업과 퀴즈를 만들면 워크플로가 두 파일을 `main`에 커밋하고 Pages 워크플로를 실행합니다. 테스트와 빌드는 Pages 워크플로에서 배포 전에 실행됩니다. 노트북을 켜 둘 필요가 없습니다.

1. GitHub 저장소의 **Settings → Secrets and variables → Actions**에서 **New repository secret**을 선택합니다. 이름을 `OPENROUTER_API_KEY`로 정하고 OpenRouter API 키를 저장합니다. 생성 작업에는 API 사용량이 발생합니다.
2. **Actions → Generate daily lesson → Run workflow**에서 `main`으로 첫 실행을 확인합니다. 새 수업이 이미 있으면 생성을 건너뛰고 Pages 배포를 요청합니다.
3. **Actions → Publish study site**에서 배포 결과와 사이트 주소를 확인합니다. 저장소의 브랜치 규칙은 자동화 토큰의 `main` 푸시를 허용해야 합니다.

[Codex GitHub Action](https://learn.chatgpt.com/docs/github-action) · [GitHub Actions 토큰 동작](https://docs.github.com/en/actions/concepts/security/github_token)
