# 변경 이력

## 0.1.1

**고친 것**
- 1개 모드(`multiple` 없음): 새 파일로 바꿀 때 기존 파일이 삭제 목록에 들어가지 않던 문제. 이제 "삭제" 표시가 붙습니다.
- 1개 모드: 제한에 걸린 파일을 넣거나 글자를 끌어다 놓으면 기존 파일이 화면에서 사라지던 문제.
- 1개 모드 카드형: 기존 파일을 지운 뒤 새 파일을 고를 버튼이 없던 문제.
- `clear()` 뒤에도 이전 글의 삭제 목록과 그룹아이디가 남던 문제.
- 저장한 뒤에도 `isDirty`가 `true`이고, 이미 지운 파일을 되돌릴 수 있던 문제 (`markSaved()` 추가).
- 서버가 보낸 거부 사유 대신 "업로드 실패 (status 400)"만 나오던 문제.
- `editable="false"`와 `required`를 같이 쓰면 폼 전송이 막히던 문제.
- 붙여넣은 이미지 이름의 시각이 UTC로 들어가던 문제.
- `upload-timeout`이 서버가 저장하는 시간까지 재서, 저장된 파일이 실패로 표시되던 문제.
- React·Vue 래퍼: `upload(options)`의 옵션이 무시되고, `headers` 등을 비워도 이전 값이 남던 문제.
- Node 서버 예제: 하위 패키지(`glob`, `minimatch`) 취약점.

**추가**
- `markSaved()`, `clear({ keepGroupId })`, `response-timeout`.
- 자동 테스트(`npm test`)와 GitHub Actions.

**바뀐 동작 (올리기 전에 확인)**
- `clear()`가 그룹아이디도 비웁니다. 비운 뒤 같은 글의 파일을 다시 불러오는 화면이면 `clear({ keepGroupId: true })`로 바꾸세요.
- `clearRemovedExisting()`을 부르면 삭제한 파일이 화면에서도 빠집니다.
- `upload-timeout`은 전송이 끝나면 멈춥니다. 서버 응답까지 제한하려면 `response-timeout`을 추가하세요.
- 수정불가 화면에서는 `validate()`가 필수·개수·용량·문서종류를 검사하지 않습니다.

## 0.1.0

첫 버전.
