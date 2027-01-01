# @mintokit/file-upload

HTML · JSP · React · Vue 어디서든 같은 태그 하나로 쓰는 첨부파일 컴포넌트입니다.
본체는 빌드가 필요 없는 웹 컴포넌트(`<file-upload>`) 파일 하나이고, React · Vue는 그 위에 얇은 래퍼만 씌웠습니다.
기능 추가나 버그 수정은 `src/file-upload.js` 한 곳만 고치면 모든 화면에 반영됩니다.

```bash
npm install @mintokit/file-upload
```

```
mintokit-fileupload/
  src/file-upload.js    본체 (이 파일 하나로 HTML/JSP에서 동작)
  src/react.js          React 래퍼
  src/vue.js            Vue 3 래퍼
  src/*.d.ts            TypeScript 타입
  examples/             게시글 수정 화면 예제 (HTML · JSP · React · Vue)
  server/               서버 예제 (Spring · FastAPI · Express) → server/README.md
```

**목차**

1. 시작하기 — HTML/JSP · React · Vue
2. 화면 모양 — 그리드형/카드형 · 높이 · 미리보기 · 수정/수정불가 · 색상 · 파일 넣는 방법 · 다국어
3. 파일 제한 — 확장자 · 개수/용량 · 중복 · 필수
4. 업로드 — 업로드 방식 · 저장 버튼(동시 업로드·취소) · 그룹아이디 · 문서종류/설명 · 실패/시간 제한/로그인 만료 · form 연동 · 순서 저장
5. 기존 파일 (수정 화면) — 불러오기 · 삭제
6. 다운로드
7. 저장 전 검사 — validate · 집계 값
8. 한 화면에 여러 개
9. 전체 목록 — 속성 · JS 프로퍼티 · 이벤트 · 메서드
10. 알아둘 점

---

## 1. 시작하기

### 1-1. HTML / JSP

`src/file-upload.js` 파일을 내려받아 정적 파일 폴더에 두고, 스크립트 하나만 넣으면 바로 태그를 쓸 수 있습니다. JSP도 결국 HTML을 내려주는 것이라 똑같습니다.

```html
<script type="module" src="/resources/js/file-upload.js"></script>

<file-upload
  variant="grid"
  label="첨부파일"
  multiple
  max-size="10485760"
  action="/api/files"
  download-url="/api/files/{id}/download"
></file-upload>
```

- 화면 전체 예제: `examples/html-example.html`, `examples/jsp-example.jsp`
- JSP에서는 `${}`가 JSP EL과 겹치므로 스크립트 안에서 JS 템플릿 문자열(`` `${x}` ``)을 쓰지 마세요. 예제는 문자열 더하기로 작성돼 있습니다.

### 1-2. React

React 18 이상에서 씁니다.

```jsx
import { useRef } from 'react';
import { FileUpload } from '@mintokit/file-upload/react';

function BoardForm() {
  const ref = useRef(null);
  return (
    <>
      <FileUpload ref={ref} variant="grid" multiple action="/api/files"
        downloadUrl="/api/files/{id}/download"
        onComplete={(results) => console.log(results)} />
      <button onClick={() => ref.current.upload()}>저장</button>
    </>
  );
}
```

- 속성은 camelCase(`maxSize`, `downloadUrl`), 이벤트는 `onXxx`(`onProgress`, `onRemoveExisting`)로 받습니다.
- 메서드는 `ref.current.upload()`처럼 ref로 부릅니다. 원본 요소가 필요하면 `ref.current.element`.
- 화면 전체 예제: `examples/react-example.jsx`

### 1-3. Vue

Vue 3.4 이상에서 씁니다.

```vue
<script setup>
import { FileUpload } from '@mintokit/file-upload/vue';
</script>

<FileUpload ref="upload" v-model:group-id="fileGrpId" variant="cards" multiple action="/api/files"
  download-url="/api/files/{id}/download"
  @upload-complete="onComplete" />
```

- 래퍼에는 따로 설정할 것이 없습니다. 래퍼 없이 `<file-upload>`를 직접 쓸 때만 `vite.config.js`에 추가합니다.
  ```js
  vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'file-upload' } } })
  ```
- 화면 전체 예제: `examples/vue-example.vue`

---

## 2. 화면 모양

### 2-1. 그리드형 / 카드형

`variant` 속성 하나로 바꿉니다. 같은 파일 목록을 다르게 그리는 것뿐이라 중간에 바꿔도 그대로 유지됩니다.

| | `variant="grid"` | `variant="cards"` (기본) |
|---|---|---|
| 모양 | 제목 · 툴바 · 표 | 파일 아이콘 타일이 옆으로 흐르다 줄바꿈 |
| 어울리는 곳 | 업무 화면, 여러 파일을 표로 관리 | 가볍게 몇 개 첨부하는 폼 |
| 추가 기능 | 체크 선택, 선택 삭제, 순서 이동(↑↓), 크게 보기 | — |

```html
<file-upload variant="grid" label="계약서"></file-upload>
<file-upload variant="cards"></file-upload>
```

### 2-2. 높이

`height`는 **컴포넌트 전체 높이**입니다. 파일이 많아져도 이 높이를 넘지 않고 목록만 안에서 스크롤됩니다.

```html
<file-upload height="320px"></file-upload>
<file-upload height="320px" resizable min-height="200px" max-height="600px"></file-upload>
```

- 주어진 높이에 맞춰 자동으로 작아집니다. 카드형은 타일이 기본 → 작게 → 아주 작게, 그리드형은 행 높이가 줄어듭니다.
- `resizable`을 주면 아래쪽 손잡이를 끌어 높이를 바꿀 수 있습니다. 손잡이를 더블클릭하면 처음 높이로 돌아갑니다.
- `min-height` / `max-height`가 없으면 끌 수 있는 범위에 제한이 없습니다.
- 끌기를 마치면 `height-change` 이벤트가 옵니다. 사용자별 높이를 저장해 두었다가 다음에 `height`로 넣어 주면 됩니다.

### 2-3. 미리보기

```html
<file-upload preview></file-upload>                       <!-- 마우스를 올리면 크게 -->
<file-upload preview preview-mode="modal"></file-upload>  <!-- 누르면 팝업으로 크게 -->
```

- 이미지 파일에는 썸네일이 붙습니다. 이미지는 잘리지 않고 전체가 보입니다.
- **PDF**는 아이콘을 누르면 팝업 안에서 바로 열립니다(`preview-mode`와 상관없음). 기존 PDF는 `loadExisting()` 항목에 `url`을 넣어야 열립니다. 이 주소는 `Content-Disposition: inline`으로 내려줘야 합니다(`attachment`면 다운로드됨). 이름만 `.pdf`이고 내용이 PDF가 아닌 파일은 열지 않고 안내 문구를 보여 줍니다.
- 팝업에서는 ←/→로 넘기고, ESC나 배경 클릭으로 닫습니다.
- 기존 파일의 썸네일은 `loadExisting()` 항목에 `url`(이미지 주소)을 넣으면 나옵니다 (→ 5-1).

### 2-4. 수정 / 수정불가

같은 화면을 권한이나 결재 상태에 따라 "수정"과 "조회"로 나눌 때 씁니다.

```html
<file-upload ...></file-upload>                    <!-- 수정 (기본) -->
<file-upload ... editable="false"></file-upload>   <!-- 수정불가 -->
<file-upload ... readonly></file-upload>           <!-- 수정불가 (같은 의미) -->
```

| | 수정 | 수정불가 |
|---|---|---|
| 파일첨부 · 드래그 · 클릭 | O | 숨김 / 막힘 |
| 파일삭제 · 전체파일삭제 · 되돌리기 | O | 숨김 |
| 순서 변경(↑↓) | O | 숨김 |
| 하단 제한 안내 · 제목 `*` | O | 숨김 |
| 상태 칩(기존/신규…) | O | 전부 "기존"이면 숨김 |
| 미리보기 · 크게 보기 · 높이 조절 | O | O |
| 다운로드 | O | O (`download-url`이 없으면 체크박스 열도 숨김) |

- JSP: `editable="${canEdit}"`
- React: `<FileUpload editable={canEdit} />` · Vue: `<FileUpload :editable="canEdit" />`
- 화면을 연 뒤에 바꿔도 바로 반영됩니다: `el.toggleAttribute('readonly', !canEdit)`. 현재 상태는 `el.readonly` / `el.editable`.
- `disabled`는 조회용이 아니라 잠시 못 쓰게 할 때 씁니다. 흐려지고 마우스·키보드 모두 막히며 다운로드도 안 됩니다. `<fieldset disabled>` 안에 있어도 같습니다.
- 버튼을 숨기는 것일 뿐입니다. 수정 권한은 서버의 업로드·삭제 API에서 다시 확인해야 합니다.

### 2-5. 색상 · 글꼴 바꾸기

CSS 변수로 바꿉니다. 아이콘도 이 색을 따라갑니다.

```css
file-upload {
  --fu-accent: #3182f6;       /* 포인트 색 (버튼, 진행바, 드래그 강조) */
  --fu-accent-soft: #e8f3ff;  /* 포인트 색의 옅은 배경 */
  --fu-error: #f04452;        /* 삭제·실패 */
  --fu-border: #e5e8eb;
  --fu-radius: 16px;          /* 바깥 모서리 */
  --fu-radius-sm: 10px;       /* 안쪽 모서리 */
  --fu-font: 'Pretendard', sans-serif;
}
```

### 2-6. 파일 넣는 방법

| 방법 | 동작 |
|---|---|
| 클릭 | 파일 선택 창 (그리드형은 "파일첨부" 버튼) |
| 끌어다 놓기 | 파일을 컴포넌트 위 아무 곳에나 놓기 |
| **폴더** 끌어다 놓기 | 폴더 안의 파일을 하위 폴더까지 전부 꺼내서 넣음 (숨김 파일 제외) |
| **붙여넣기** (Ctrl+V) | 캡처한 이미지나 탐색기에서 복사한 파일. 이름이 `붙여넣은_이미지_20261222143000.png`처럼 바뀜 |

- 붙여넣기는 마우스가 올라가 있거나 포커스가 있는 컴포넌트 하나에만 들어갑니다. 다른 입력칸에 글자를 붙여넣을 때는 건드리지 않습니다.
- 어떤 방법이든 3장의 제한 검사를 똑같이 거칩니다.

### 2-7. 다국어

한국어(`ko`, 기본) · 영어(`en`) · 일본어(`ja`) · 중국어 간체(`zh`)가 들어 있습니다. 버튼, 안내, 상태, 검사 메시지가 모두 바뀝니다.

```js
import { FileUploadElement } from '@mintokit/file-upload';
FileUploadElement.locale = 'en';     // 화면 전체. 떠 있는 것도 바로 바뀜
FileUploadElement.locale = 'auto';   // <html lang="en"> 처럼 화면의 lang 속성을 따라감
```
```html
<file-upload locale="ja"></file-upload>   <!-- 하나만 다르게 -->
```

**변수로 받기**: 값이 바뀌면 화면도 바로 바뀝니다. `ko` · `ko-KR` · `ko_KR` 모두 됩니다.

| 환경 | 쓰는 법 |
|---|---|
| Vue | `<FileUpload :locale="lang" />` |
| React | `<FileUpload locale={lang} />` |
| JSP | `<file-upload locale="${pageContext.response.locale}">` |
| HTML | `el.locale = lang;` |

- 여러 언어를 쓰는 화면이면 언어를 바꾸는 곳에서 `FileUploadElement.locale`만 같이 바꾸면 됩니다.
- `auto`를 쓰기 전에 `<html lang>`이 실제 화면 언어와 맞는지 확인하세요. 프로젝트 템플릿이 `en`으로 되어 있는 경우가 많습니다.
- 직접 넣은 `label`, `category-label`, 문서종류 이름은 번역되지 않습니다. 화면에서 언어에 맞는 값을 넣어 주세요.

**언어 추가 · 문구 바꾸기**: 필요한 문구만 적으면 됩니다. 새 언어에서 빠진 문구는 영어로 나옵니다.
```js
FileUploadElement.addLocale('vi', { attach: 'Đính kèm', delete: 'Xóa', tooMany: 'Tối đa {n} tệp.' });
FileUploadElement.addLocale('ko', { attach: '파일 선택' });   // 기존 문구 바꾸기
FileUploadElement.getMessages('en');                           // 전체 문구와 이름 보기
```

---

## 3. 파일 제한

화면에서의 제한은 사용자 안내용입니다. 요청을 직접 만들면 우회되므로 **서버에서도 반드시 다시 검사**하세요 (→ `server/README.md`).
제한에 걸린 파일은 목록에 들어가지 않고 위쪽에 사유가 표시되며, `validate-error` 이벤트가 옵니다. 언어와 상관없이 구분하려면 `reason`(문구) 대신 `code`를 쓰세요.

### 3-1. 확장자

```html
<file-upload accept=".pdf,.hwp,.xlsx,image/*"></file-upload>   <!-- 이것만 허용 -->
<file-upload exclude=".exe,.bat,.sh,.js"></file-upload>         <!-- 이것만 막음 -->
```

- 둘 다 쓰면 `exclude`가 먼저 적용됩니다.
- `.pdf`처럼 확장자로, `image/*`처럼 종류로 적을 수 있습니다.

### 3-2. 개수 · 용량

```html
<file-upload multiple max-files="10" max-size="10485760" max-total-size="52428800"></file-upload>
```

| 속성 | 뜻 | 예 |
|---|---|---|
| `multiple` | 여러 개 선택 허용 (없으면 1개만, 새로 넣으면 교체) | |
| `max-files` | 최대 개수 | `10` |
| `max-size` | 파일 하나 최대 용량 (byte) | `10485760` = 10MB |
| `max-total-size` | 전체 합계 최대 용량 (byte) | `52428800` = 50MB |

- "삭제" 표시한 기존 파일은 개수·용량 계산에서 빠집니다.
- **빈 파일(0바이트)**은 항상 막습니다.

### 3-3. 같은 파일 두 번 넣기

```html
<file-upload multiple no-duplicate></file-upload>
```

- `no-duplicate`를 주면 **이름과 용량이 둘 다 같은** 파일이 이미 목록에 있을 때 "이미 추가된 파일입니다"로 막습니다.
- 기존 파일(`loadExisting`)과도 비교합니다. "삭제" 표시한 파일과는 비교하지 않습니다.
- 이름이 같아도 용량이 다르면(수정본 등) 들어갑니다. 속성이 없으면 막지 않습니다(기본).

### 3-4. 필수

```html
<file-upload required></file-upload>               <!-- 1개 이상 -->
<file-upload required min-files="2"></file-upload> <!-- 2개 이상 -->
```

- 그리드형 제목 옆에 `*`가 붙습니다.
- 검사는 저장할 때 `validate()`로 합니다 (→ 7-1).

---

## 4. 업로드

### 4-1. 업로드 방식

| 방식 | 설정 | 동작 |
|---|---|---|
| multipart (일반) | `action="/api/files"` | 파일 하나당 `multipart/form-data` POST 한 번. 필드명은 `name` 속성(기본 `file`) |
| presigned (S3 등) | `presign-endpoint="/api/files/presign"` | 서버에서 임시 업로드 주소를 받아 그 주소로 직접 전송 |
| 직접 처리 | `el.uploader = async (item, onProgress) => {...}` | 업로드를 원하는 방식으로 직접 구현 |

- `mode` 속성으로 명시할 수도 있습니다: `multipart` · `presigned` · `manual`. 없으면 위 설정으로 자동 판단합니다.
- 토큰 인증이면 `el.headers = { Authorization: 'Bearer …' }`. 업로드·다운로드 모두 이 헤더가 붙습니다. 세션 쿠키 방식이면 할 일이 없습니다.

#### presigned 서버 규격

`presign-endpoint`로 이런 요청이 갑니다.

```json
{ "filename": "photo.jpg", "contentType": "image/jpeg", "size": 102400, "groupId": "G-123" }
```

서버는 둘 중 한 형태로 응답합니다. **`id`와 `groupId`를 꼭 함께 주세요.** 저장소(S3)는 파일아이디를 모르기 때문에, 주소를 발급할 때 서버가 정해 알려 줘야 글과 연결됩니다.

```jsonc
// PUT 업로드 (S3 presigned PUT URL 등)
{ "id": "FILE_01", "groupId": "G-123", "url": "https://...", "method": "PUT", "headers": { "Content-Type": "image/jpeg" } }

// POST 정책 방식 (필드 + 파일을 FormData로 전송)
{ "id": "FILE_01", "groupId": "G-123", "url": "https://bucket.s3.amazonaws.com", "fields": { "key": "...", "policy": "...", "signature": "..." } }
```

- `el.headers`(인증 토큰)는 주소를 발급받는 우리 서버로만 보냅니다. 저장소로 보낼 헤더는 응답의 `headers`에 넣으세요.
- 주소만 받고 업로드가 실패할 수 있으니, 글을 저장할 때 서버가 저장소에 파일이 실제로 있는지 확인하는 것이 안전합니다.
- 요청 바디를 바꾸려면 `el.presignRequestBuilder = (file, groupId) => ({ ... })`.

### 4-2. 저장 버튼에서 올리기

기본은 파일을 넣어도 바로 올라가지 않고 "신규" 상태로 기다립니다. 저장 버튼에서 `upload()`를 부르면 그때 올라갑니다.

```html
<file-upload id="attach" variant="grid" action="/api/files"
  progress-modal progress-modal-text="첨부파일을 저장하고 있습니다"></file-upload>
<button id="saveBtn">저장</button>

<script type="module">
  const el = document.getElementById('attach');
  document.getElementById('saveBtn').addEventListener('click', async () => {
    await el.upload();   // 이 동안 진행률 팝업이 화면 맨 위에 뜸
    // 이어서 게시글 저장 API 호출
  });
</script>
```

- 넣자마자 올리려면 `auto-upload` 속성을 줍니다.
- `progress-modal`이 없으면 팝업 없이 각 파일 상태 칩(대기 → 진행 n% → 완료/실패)으로만 보입니다.
- 실패한 파일은 다음 `upload()` 때 다시 시도합니다.

#### 동시 업로드 수

파일을 한꺼번에 다 보내지 않고 **3개씩** 올립니다. 나머지는 "대기"로 줄을 서 있다가 하나가 끝나면 다음 것이 시작됩니다.
파일이 많아도 브라우저·서버에 부하가 몰리지 않습니다.

```html
<file-upload max-concurrent="5"></file-upload>   <!-- 5개씩 -->
```

#### 업로드 취소

| 방법 | 동작 |
|---|---|
| 상태 칩 옆 ✕ 버튼 | 그 파일만 취소 (올리는 중이든 대기 중이든) |
| 진행률 팝업의 "업로드 취소" | 전부 취소 (`uploadAll` 팝업이면 묶인 컴포넌트 모두) |
| `el.cancelUpload(id)` / `el.cancelAll()` | 코드로 취소 |

- 취소한 파일은 실패가 아니라 **"신규"로 돌아갑니다.** 다시 `upload()`하거나 지우면 됩니다. `upload-cancel` 이벤트가 옵니다.
- 취소하면 `upload()`가 끝나고 돌아오므로, 저장 흐름에서는 바로 다음의 `validate({ uploaded: true })`에서 "아직 업로드되지 않은 파일"로 걸려 글 저장이 멈춥니다.
- 직접 만든 업로더(`el.uploader`)는 세 번째 인자로 취소 신호를 받습니다: `el.uploader = (item, onProgress, signal) => fetch(url, { method: 'POST', body, signal })`

### 4-3. 그룹아이디 · 파일아이디

첨부파일 테이블이 "그룹아이디(글 하나에 딸린 묶음) + 파일아이디(묶음 안의 한 건)" 구조일 때 씁니다 (예: `atchFileId` + `fileSn`).

1. **보낼 때**: 그룹아이디가 있으면 업로드 요청에 `groupId`로 같이 보냅니다. 새 글이면 비워 둡니다.
2. **받을 때**: 서버 응답의 `id`(파일아이디), `groupId`(그룹아이디), `downloadUrl`(선택)을 자동으로 읽습니다.
3. **새 글이면**: 첫 파일만 먼저 올려 그룹아이디를 발급받고, 나머지 파일은 그 그룹아이디로 올립니다. 그래서 파일이 여러 개여도 한 그룹으로 묶입니다.
4. **업로드가 끝나면**: 화면 변수에 그룹아이디가 들어와 있으니, 글 저장에 그대로 넘기면 됩니다.

#### 화면 변수로 받기

속성 이름은 `group-id`와 `file-grp-id` 둘 다 됩니다. 변수는 비워 두고 시작하고, 저장 버튼에서 `upload()`가 끝나면 채워집니다.

**Vue** — `v-model`로 묶으면 변수에 자동으로 들어옵니다.
```vue
<FileUpload ref="attach" v-model:group-id="fileGrpId" action="/api/files" multiple />
```
```js
const fileGrpId = ref(null);
async function save() {
  await attach.value.upload();
  await api.saveBoard({ title: title.value, fileGrpId: fileGrpId.value });
}
```

**React** — state로 받되, 저장 함수 안에서는 `upload()`가 돌려준 값을 씁니다(state는 다음 렌더에 바뀜).
```jsx
const [fileGrpId, setFileGrpId] = useState(null);
<FileUpload ref={ref} groupId={fileGrpId} onGroupIdChange={setFileGrpId} action="/api/files" multiple />

const { groupId } = await ref.current.upload();
await api.saveBoard({ title, fileGrpId: groupId });
```

**HTML · JSP** — 서버가 그려 준 값으로 시작하고, `upload()` 결과나 `el.groupId`에서 꺼냅니다.
```html
<file-upload id="attach" file-grp-id="${board.fileGrpId}" action="/api/files" multiple></file-upload>
```
```js
const { groupId } = await el.upload();   // el.groupId 도 같은 값
```

> `file-grp-id="{{변수}}"`나 `${변수}`처럼 값을 써 넣기만 하는 문법은 화면 → 컴포넌트 한 방향입니다. 발급된 값을 변수로 돌려받으려면 위처럼 `v-model`, `onGroupIdChange`, `upload()` 결과 중 하나를 쓰세요.
> 일반 `<form>` 전송이면 `form-name="fileGrpId"`만 주면 됩니다 (→ 4-6).

#### 서버 응답 필드명이 다를 때

```js
el.responseIdMapper = (res) => ({ serverId: res.fileSn, groupId: res.atchFileId });
```

### 4-4. 문서종류 · 설명

첨부파일마다 **어떤 서류인지 고르는 칸**과 **메모를 적는 칸**을 붙입니다.
선택 기능이라, 속성을 안 넣으면 칸이 생기지 않고 기본 모양 그대로입니다.

```html
<file-upload variant="grid" categories="계약서,견적서,기타" category-required describe></file-upload>
```

넣으면 그리드에 열이 두 개 생깁니다.

```
No  상태  파일명            문서종류        설명                    파일 크기
1   신규  계약서_최종.pdf   [계약서   ▼]   [원본, 날인본        ]    312KB
2   신규  견적서.xlsx       [견적서   ▼]   [1차 견적            ]     52KB
3   신규  현장사진.zip      [선택     ▼]   [                    ]    2.3MB   ← 필수인데 안 고르면 빨간 테두리
```

| 속성 | 뜻 |
|---|---|
| `categories` | **고르는 칸(드롭다운)**을 만들고 선택지를 정함 (콤마 구분). 업무에 맞게 `사업자등록증,통장사본,기타`처럼 자유롭게. 그리드형은 열, 카드형은 타일 안에 들어감. 코드로 저장하려면 `A:계약서,B:견적서` (→ 아래 "코드로 저장하기") |
| `category-required` | 고르는 칸 필수. 안 고른 칸은 빨갛게 표시되고 `validate()`에서 `category-required`로 걸림 |
| `describe` | **글 적는 칸**을 만듦 (그리드형만, 200자). 그리드 폭이 좁으면 숨겨짐 |
| `category-label` · `describe-label` | 두 열의 제목. 기본은 `문서종류` · `설명`. 예: `category-label="서류구분" describe-label="비고"` |

고른 값과 적은 글은 업로드할 때 서버로 같이 가고, 테이블의 `CATEGORY_CD` · `FILE_DESC` 컬럼에 저장합니다 (`server/README.md` 테이블 예시).

- **새 파일**: 업로드할 때 `category`, `description` 필드로 같이 보냅니다.
- **기존 파일**: 바꾸면 `getChangedMeta()`에 모입니다. 저장 버튼을 누를 때 글 저장 요청에 담아 보냅니다 (→ 5-2 저장 버튼).
- 불러올 때는 `loadExisting()` 항목에 `category`, `description`을 넣습니다.
- 스크립트로 바꾸려면 `el.setFileMeta(id, { category: '계약서' })`. 바뀔 때마다 `file-meta-change` 이벤트가 옵니다.

#### 코드로 저장하기

화면에는 이름("계약서")이 보이고, 저장은 코드(`A`)로 합니다. `코드:이름`으로 적으면 됩니다.

```html
<file-upload variant="grid" categories="A:계약서,B:견적서,C:기타"></file-upload>
```

공통코드 목록처럼 **변수로 받은 배열**도 그대로 넣을 수 있습니다. 나중에 조회가 끝나 값이 바뀌면 선택칸도 따라 바뀝니다.

```js
const docKinds = [{ code: 'A', name: '계약서' }, { code: 'B', name: '견적서' }];
```

| 환경 | 쓰는 법 |
|---|---|
| Vue | `<FileUpload :categories="docKinds" />` |
| React | `<FileUpload categories={docKinds} />` |
| HTML | `el.categories = docKinds;` |
| JSP | `categories="<c:out value='${docKindsJson}'/>"` (배열을 JSON 문자열로 내려준 것) |

- **키 이름이 다르면** `category-keys="코드키,이름키"`로 알려 줍니다. 예: 목록이 `[{ cd: 'A', cdNm: '계약서' }]`이면 `category-keys="cd,cdNm"` (React·Vue는 `categoryKeys`). `value`/`label`은 따로 안 적어도 됩니다.
- **서버와 주고받는 값은 모두 코드**입니다: 업로드 요청, `loadExisting()` 항목, `getChangedMeta()`, `setFileMeta()`. 이름은 화면에만 쓰입니다.
- 이름이 필요하면 `el.categoryName('A')` → `"계약서"`. `file-meta-change` 이벤트에도 `categoryName`이 들어 있습니다.
- 저장된 코드가 지금 목록에 없으면(폐기된 코드 등) 코드를 그대로 보여 주고 값도 유지합니다.
- 이름에 `:`나 `,`가 들어가면 문자열 대신 배열로 넣으세요.

#### 서버 필드 이름 바꾸기

서버 API의 필드 이름이 `groupId` · `category` · `description`이 아니면 화면에서 맞춥니다. 서버 코드는 고치지 않아도 됩니다.

```html
<file-upload categories="계약서,견적서" describe
  category-label="서류구분" describe-label="비고"
  field-group-id="fileGrpId" field-category="docKind" field-description="docMemo"></file-upload>
```

| 속성 | 바뀌는 것 | 기본값 |
|---|---|---|
| `category-label` | 문서종류 열 제목, 안내 문구 | `문서종류` |
| `describe-label` | 설명 열 제목, 입력칸 안내 | `설명` |
| `field-group-id` | 그룹아이디 필드 이름 | `groupId` |
| `field-category` | 문서종류 필드 이름 | `category` |
| `field-description` | 설명 필드 이름 | `description` |

필드 이름은 아래에 모두 적용됩니다.
- **업로드 요청**: `fileGrpId`, `docKind`, `docMemo`로 보냅니다.
- **업로드 응답**: 그룹아이디를 `fileGrpId`에서 읽습니다.
- **`loadExisting()` 항목**: `{ id, name, size, fileGrpId, docKind, docMemo }` 그대로 넣어도 됩니다.
- **`getChangedMeta()` 결과**: `fileGrpId`, `docKind`, `docMemo` 키가 같이 들어 있어 그대로 서버에 보내면 됩니다.

### 4-5. 실패 · 시간 제한 · 로그인 만료

```html
<file-upload action="/api/files" upload-timeout="60"></file-upload>
```

- **다시 올리기**: 실패한 파일은 상태 칩 옆에 ↻ 버튼이 생깁니다. 누르면 그 파일만 다시 올립니다(`el.retryFile(id)`). 저장 버튼에서 `upload()`를 다시 불러도 실패한 파일을 다시 시도합니다.
- **실패 사유**: 서버가 `4xx`로 답하면서 JSON에 `message`(또는 `detail`)를 넣으면 그 문구를 파일 아래에 그대로 보여 줍니다. 좁은 화면에서는 상태 칩에 마우스를 올리면 나옵니다. `5xx`는 내부 오류 내용이 섞일 수 있어 보여 주지 않습니다.
- **시간 제한**: `upload-timeout="60"`이면 **보내는 중에 60초 동안 진행이 없을 때** 실패 처리합니다. 큰 파일이 천천히 올라가는 중에는 끊지 않습니다. 없으면 무제한입니다.
- **서버 응답 제한**: 다 보낸 뒤 서버가 저장하는 시간은 `upload-timeout`에 넣지 않습니다. 이것도 제한하려면 `response-timeout="300"`을 따로 주세요. 너무 짧으면 서버에는 저장됐는데 "실패"로 보여 파일이 두 번 올라갈 수 있습니다.
- **로그인 만료**: 서버가 `401`/`403`을 주면 파일은 "로그인이 만료되었습니다" / "권한이 없습니다"로 실패하고, `auth-error` 이벤트가 **한 번만** 옵니다(여러 파일이 동시에 실패해도). 다운로드도 같습니다.
  ```js
  el.addEventListener('auth-error', (e) => {
    if (e.detail.status === 401 && confirm('로그인이 만료되었습니다. 다시 로그인할까요?')) location.href = '/login';
  });
  ```

### 4-6. `<form>` 연동

일반 `<form>` 전송(JSP 등)에 그룹아이디를 자동으로 싣습니다. 숨은 input을 따로 만들 필요가 없습니다.

```html
<form action="/board/save" method="post">
  <input name="title">
  <file-upload form-name="atchFileId" form-delete-name="deleteFileIds" required action="/api/files"></file-upload>
  <button>저장</button>
</form>

<script type="module">
  const form = document.querySelector('form');
  const el = form.querySelector('file-upload');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;   // required / min-files 를 못 채우면 여기서 막힘
    await el.upload();                     // 파일 먼저 올리고
    form.submit();                         // atchFileId, deleteFileIds 가 같이 전송됨
  });
</script>
```

| 속성 | 전송되는 값 |
|---|---|
| `form-name` | 그룹아이디 |
| `form-delete-name` | "삭제" 표시한 서버 파일 ID (콤마 구분, 예: `101,102`) |
| `form-order-name` | 화면 순서대로 서버 파일 ID (콤마 구분, 예: `13,12,15`) (→ 4-7) |

### 4-7. 순서 저장

그리드의 ↑↓로 바꾼 순서를 서버에 저장합니다. 다시 열었을 때도 같은 순서로 나옵니다.

1. **업로드할 때**: 파일마다 지금 화면 순서(1부터)를 `sortOrder` 필드로 같이 보냅니다.
2. **저장할 때**: 업로드 뒤에 `getOrder()`로 전체 순서(`[13, 12, 15]`)를 받아 글 저장 요청에 담아 보냅니다 (→ 5-2 저장 버튼). 기존 파일 순서를 바꾼 경우까지 맞춰집니다.
3. **불러올 때**: 서버가 `sortOrder` 순서로 정렬해서 내려주면 `loadExisting()`이 그 순서대로 보여 줍니다.

- `getOrder()`는 `[{ id, serverId, sortOrder }]` (삭제 표시 제외, 서버에 있는 파일만, `sortOrder`는 1부터)를 돌려줍니다.
- 순서를 바꿨는지는 `el.isOrderChanged`로 알 수 있습니다. 바뀐 경우만 보내도 되고, 매번 보내도 됩니다.
- 순서 필드 이름이 다르면 `field-sort-order="sortOrd"`. 테이블 컬럼은 `SORT_ORD` (`server/README.md`).

---

## 5. 기존 파일 (수정 화면)

### 5-1. 불러오기

```js
el.groupId = 'ATCH_000123';
el.loadExisting([
  { id: 'FILE_01', name: '견적서.pdf', size: 203000 },
  { id: 'FILE_02', name: '현장사진.jpg', size: 88000, url: '/files/FILE_02/thumb' },
]);
```

| 항목 | 필수 | 뜻 |
|---|---|---|
| `id` | O | 서버 파일아이디 |
| `name` | O | 표시할 파일명 |
| `size` | O | 용량(byte) |
| `groupId` | | 없으면 `el.groupId` |
| `url` | | 미리보기 주소 — 이미지 썸네일, PDF 뷰어 (`preview`일 때) |
| `category` · `description` | | 문서종류 · 설명 (→ 4-4) |
| `downloadUrl` | | 이 파일만 다른 다운로드 주소를 쓸 때 |

- "기존" 상태로 표시되고, `upload()`가 다시 올리지 않습니다.
- JSP에서는 `data-existing="<c:out value='${existingFilesJson}'/>"`처럼 JSON을 넣고 `JSON.parse`로 읽는 방법이 편합니다 (`examples/jsp-example.jsp`).

### 5-2. 삭제 처리

서버에 이미 있는 파일(기존 파일, 방금 업로드한 파일)을 지우면 **바로 서버에서 지우지 않고** "삭제" 표시만 합니다.
사용자가 되돌릴 수 있고, 실제 삭제는 **저장 버튼을 누를 때 글 저장과 함께** 처리합니다. 아직 업로드 안 한 새 파일은 목록에서 바로 빠집니다.

#### 저장 버튼 — 권장 순서

```js
async function save() {
  // ① 검사
  const v = el.validate();
  if (!v.valid) return alert(v.message);

  // ② 새 파일 업로드
  await el.upload();
  const v2 = el.validate({ uploaded: true });          // 취소·실패한 파일이 있으면 여기서 멈춤
  if (!v2.valid) return alert(v2.message);

  // ③ 글 저장 — 파일 삭제·순서·문서종류 변경을 같은 요청에 담아 서버가 한 트랜잭션으로 처리
  const res = await fetch('/board/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title, content,
      fileGrpId: el.groupId,                                            // 그룹아이디
      deleteFileIds: el.getRemovedExisting().map((f) => f.serverId),    // 삭제할 파일
      fileOrder: el.getOrder().map((o) => o.serverId),                  // 순서
      changedMeta: el.getChangedMeta(),                                 // 문서종류·설명 바뀐 것
    }),
  });
  if (!res.ok) return alert('저장하지 못했습니다.');

  // ④ 저장이 성공하면 "저장된 상태"로 바꿈 (실패했으면 부르지 말 것)
  el.markSaved();
}
```

**삭제를 글 저장 요청에 넣는 이유**: 업로드 뒤에 `DELETE`를 따로 부르면, 파일은 지워졌는데 글 저장이 실패하는 경우가 생깁니다. 글 저장과 같은 트랜잭션에서 처리하면 글 저장이 실패할 때 삭제도 같이 취소됩니다.

서버(글 저장 API)에서는 같은 트랜잭션 안에서 이렇게 처리합니다.
- `deleteFileIds` → `UPDATE ATCH_FILE SET DEL_YN='Y' WHERE FILE_ID IN (…) AND FILE_GRP_ID=?`
- `fileOrder` → 순서대로 `SORT_ORD = 1, 2, 3 …`
- `changedMeta` → `CATEGORY_CD`, `FILE_DESC` UPDATE

물리 파일은 바로 지우지 않고 `DEL_YN`만 바꾸는 게 안전합니다. 디스크에서 지운 파일은 롤백으로 되돌릴 수 없기 때문입니다. 물리 파일 정리는 필요할 때 따로 합니다 (`server/README.md`).

- 지우거나 되돌릴 때마다 `remove-existing` / `restore-existing` 이벤트가 옵니다.
- 서버 예제의 `DELETE /api/files/{id}` · `PATCH` · `PUT order`는 글 저장과 상관없이 **바로** 처리해야 하는 화면(예: 첨부파일 관리 화면)에서 쓰는 개별 API입니다.
- `markSaved()`를 부르면 올린 파일은 "기존"으로 바뀌고, 삭제 표시한 파일은 목록에서 빠지고, `isDirty`가 `false`가 됩니다. 저장 후 같은 화면에 머물 때 꼭 부르세요.
- `clear()`는 화면을 완전히 비웁니다. 삭제 목록과 **그룹아이디도 비우므로** 바로 다음 글을 쓸 수 있습니다. 같은 글의 파일을 다시 불러올 때는 `clear({ keepGroupId: true })`를 쓰세요.
- `multiple`이 없으면(1개 모드) 새 파일을 넣을 때 기존 파일에 자동으로 "삭제" 표시가 붙고 `getRemovedExisting()`에 들어갑니다. 제한에 걸린 파일을 넣으면 기존 파일은 그대로 있습니다.

---

## 6. 다운로드

`download-url`을 주면 켜집니다. `{id}`는 서버 파일아이디, `{groupId}`는 그룹아이디로 바뀝니다.

```html
<file-upload variant="grid"
  download-url="/api/files/{id}/download"
  download-zip-url="/api/files/zip"></file-upload>
```

| 위치 | 동작 |
|---|---|
| 그리드형 파일명 | 누르면 그 파일 다운로드 (Enter/Space도 됨) |
| 그리드형 툴바 ⤓ | 체크한 파일 다운로드, 체크가 없으면 전체. 2개 이상이고 `download-zip-url`이 있으면 ZIP 하나로 (`?ids=1,2,3`) |
| 카드형 타일 | 마우스를 올리면 왼쪽 위에 ⤓ 버튼. 파일명을 눌러도 됨 |

- **주소 순서**: 파일별 `downloadUrl`(불러오기 항목·업로드 응답) → `download-url`.
- **업로드 전 새 파일**: 서버에 없으니 브라우저에 있는 원본을 그대로 저장합니다.
- **인증**: 세션 쿠키면 링크로 바로 받습니다(큰 파일도 메모리 사용 없음). `el.headers`가 있으면 헤더를 붙여 받고, 파일명은 응답의 `Content-Disposition`에서 읽습니다(한글 지원).
- **막기 / 기록**: `file-download` 이벤트에서 `e.preventDefault()`하면 다운로드하지 않습니다.
  ```js
  el.addEventListener('file-download', (e) => {
    if (!canDownload) { e.preventDefault(); alert('다운로드 권한이 없습니다.'); }
  });
  ```
- **직접 처리**: `el.downloader = async (item) => {...}`. `item.downloadUrl`에 계산된 주소가 들어 있습니다.

---

## 7. 저장 전 검사

### 7-1. validate

```js
const v = el.validate();                     // 올리기 전: 필수·개수·용량·실패 파일
if (!v.valid) return alert(v.message);

await el.upload();

const v2 = el.validate({ uploaded: true });  // 올린 후: 안 올라간 파일·실패 파일이 없는지
if (!v2.valid) return alert(v2.message);
```

수정불가 화면에서는 사용자가 고칠 수 없으므로 필수·개수·용량·문서종류를 검사하지 않습니다.

결과: `{ valid, message, errors: [{ code, message }] }` — `message`는 첫 번째 사유라 바로 `alert` 해도 됩니다.

| code | 언제 |
|---|---|
| `uploading` | 업로드 진행 중 |
| `required` | `required`인데 0개 |
| `min-files` | `min-files`보다 적음 |
| `max-files` | `max-files`보다 많음 |
| `max-total-size` | 전체 용량 초과 |
| `category-required` | 문서종류를 안 고른 파일이 있음 (`category-required`일 때) |
| `upload-error` | 업로드 실패 파일이 있음 |
| `not-uploaded` | `{ uploaded: true }`일 때 아직 안 올라간 파일이 있음 |

`el.validate({ required: true, minFiles: 3 })`처럼 넘기면 속성 대신 그 값으로 검사합니다.

### 7-2. 집계 값

모두 **저장 후 남을 파일 기준**(삭제 표시 제외)입니다. 하단 "파일 N개 · 용량"도 같은 값입니다.

| 값 | 뜻 |
|---|---|
| `el.totalRowSize` / `el.totalSize` | 파일 개수 / 전체 용량(byte) |
| `el.newRowSize` / `el.newSize` | 아직 서버에 없는 새 파일 개수 / 용량 |
| `el.removedRowSize` | "삭제" 표시한 기존 파일 개수 |
| `el.errorRowSize` | 업로드 실패 개수 |
| `el.remainingRowSize` / `el.remainingSize` | 더 넣을 수 있는 개수 / 용량 (제한 없으면 `Infinity`) |
| `el.isUploading` | 업로드 중인지 |
| `el.isDirty` | 화면을 연 뒤 바뀐 게 있는지 (추가·삭제·업로드·문서종류/설명 변경) → "저장하지 않고 나가기" 확인에 |
| `el.getSummary()` | 위 값 전부를 객체 하나로 |
| `FileUploadElement.formatBytes(52428800)` | `"50MB"` — 안내 문구 만들 때 |

```js
window.addEventListener('beforeunload', (e) => { if (el.isDirty) e.preventDefault(); });
```

---

## 8. 한 화면에 여러 개

예: 계약서 + 증빙서류. 각각 그룹아이디를 따로 가집니다.
`uploadAll` · `validateAll`로 묶으면 **검사는 한 번에, 진행률 팝업은 하나로** 나옵니다.

```html
<file-upload id="contract" variant="grid" label="계약서"   group-id="${board.contractAtchFileId}" required></file-upload>
<file-upload id="evidence" variant="grid" label="증빙서류" group-id="${board.evidenceAtchFileId}" min-files="2"></file-upload>

<script type="module">
  import { FileUploadElement } from '/resources/js/file-upload.js';
  const all = [document.getElementById('contract'), document.getElementById('evidence')];

  async function save() {
    const v = FileUploadElement.validateAll(all);            // errors[i].label 로 어느 칸인지 알 수 있음
    if (!v.valid) return alert(v.message);

    await FileUploadElement.uploadAll(all, { text: '첨부파일을 저장하고 있습니다' });

    const v2 = FileUploadElement.validateAll(all, { uploaded: true });
    if (!v2.valid) return alert(v2.message);

    const [contract, evidence] = all;
    const res = await fetch('/api/board/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contractAtchFileId: contract.groupId,
        contractDeleteFileIds: contract.getRemovedExisting().map((f) => f.serverId),
        evidenceAtchFileId: evidence.groupId,
        evidenceDeleteFileIds: evidence.getRemovedExisting().map((f) => f.serverId),
      }),
    });
    if (res.ok) all.forEach((el) => el.markSaved());
  }
</script>
```

- `uploadAll(elements, { text, modal })` — `modal: false`면 팝업 없이 올리기만 합니다.
- React · Vue에서는 ref의 `element`를 넘깁니다: `FileUploadElement.uploadAll([ref1.current.element, ref2.current.element])`

---

## 9. 전체 목록

### 9-1. 속성

| 분류 | 속성 | 뜻 | 기본값 |
|---|---|---|---|
| 모양 | `variant` | `grid` · `cards` | `cards` |
| | `label` | 그리드형 제목 | `첨부파일` |
| | `height` | 전체 높이 (→ 2-2) | 내용만큼 |
| | `resizable` | 손잡이로 높이 조절 | 꺼짐 |
| | `min-height` · `max-height` | `resizable` 범위 | 제한 없음 |
| | `preview` | 이미지 썸네일 | 꺼짐 |
| | `preview-mode` | `hover` · `modal` | `hover` |
| | `readonly` · `editable="false"` | 수정불가 (→ 2-4) | 수정 |
| | `locale` | `ko` · `en` · `ja` · `zh` · `auto` (→ 2-7) | `ko` |
| | `disabled` | 전체 비활성 (흐리게, 아무것도 못 누름) | 꺼짐 |
| 제한 | `multiple` | 여러 개 허용 | 꺼짐 |
| | `accept` | 허용 확장자·종류 | 제한 없음 |
| | `exclude` | 금지 확장자·종류 (`accept`보다 우선) | 없음 |
| | `max-files` | 최대 개수 | 제한 없음 |
| | `max-size` | 파일당 최대 용량(byte) | 제한 없음 |
| | `max-total-size` | 전체 최대 용량(byte) | 제한 없음 |
| | `required` | 1개 이상 필수 | 꺼짐 |
| | `min-files` | 최소 개수 | 없음 |
| 업로드 | `action` | multipart 업로드 주소 | — |
| | `method` | multipart HTTP 메서드 | `POST` |
| | `name` | multipart 파일 필드명 | `file` |
| | `presign-endpoint` | presigned 주소 발급 API | — |
| | `mode` | `multipart` · `presigned` · `manual` | 자동 판단 |
| | `auto-upload` | 넣자마자 업로드 | 꺼짐 |
| | `group-id` · `file-grp-id` | 그룹아이디 (둘 다 같은 뜻, → 4-3) | — |
| | `progress-modal` | 업로드 중 진행률 팝업 | 꺼짐 |
| | `progress-modal-text` | 팝업 제목 | `저장 중입니다` |
| | `upload-timeout` | 보내는 중에 N초 동안 진행이 없으면 실패 | 무제한 |
| | `response-timeout` | 다 보낸 뒤 서버 응답을 기다리는 최대 시간(초) | 무제한 |
| | `max-concurrent` | 동시에 올리는 파일 수 | `3` |
| | `field-sort-order` | 업로드 때 보내는 순서 필드 이름 | `sortOrder` |
| 제한 | `no-duplicate` | 같은 파일(이름+용량) 두 번 넣기 막기 | 꺼짐 |
| 문서종류 | `categories` | 문서종류 선택지. `이름,이름` · `코드:이름,코드:이름` · 배열(JSON) (→ 4-4) | 없음 |
| | `category-keys` | 코드 목록의 키 이름. 예: `cd,cdNm` | `code,name` |
| | `category-required` | 문서종류 필수 | 꺼짐 |
| | `describe` | 설명 입력칸 (그리드형) | 꺼짐 |
| | `category-label` · `describe-label` | 열 제목 | `문서종류` · `설명` |
| | `field-group-id` · `field-category` · `field-description` | 서버 필드 이름 (→ 4-4) | `groupId` · `category` · `description` |
| form | `form-name` | `<form>` 전송 시 그룹아이디 필드명 | 없음 |
| | `form-delete-name` | `<form>` 전송 시 삭제 파일 ID 필드명 | 없음 |
| | `form-order-name` | `<form>` 전송 시 순서(파일 ID) 필드명 | 없음 |
| 다운로드 | `download-url` | 다운로드 주소 (`{id}`, `{groupId}`) | 꺼짐 |
| | `download-zip-url` | 여러 개 ZIP 주소 | 하나씩 차례로 |

### 9-2. JS 프로퍼티

함수나 객체처럼 속성(문자열)으로 못 넘기는 값입니다. React · Vue 래퍼에서는 같은 이름의 prop으로 넘깁니다.

| 프로퍼티 | 뜻 |
|---|---|
| `el.headers` | 업로드·다운로드 요청에 붙일 헤더. 예: `{ Authorization: 'Bearer …' }` |
| `el.groupId` | 그룹아이디 읽기/쓰기 |
| `el.responseIdMapper` | `(res) => ({ serverId, groupId, downloadUrl })` — 응답 필드명이 다를 때 |
| `el.uploader` | `async (item, onProgress) => res` — 업로드 직접 처리 |
| `el.downloader` | `async (item) => {}` — 다운로드 직접 처리 |
| `el.presignRequestBuilder` | `(file, groupId) => body` — presigned 요청 바디 |

### 9-3. 이벤트

모두 `el.addEventListener(이름, (e) => e.detail)`로 받습니다. React는 `onXxx`, Vue는 `@이름`.

| 이벤트 | React | detail | 언제 |
|---|---|---|---|
| `files-change` | `onFilesChange` | `{ files }` | 목록이 바뀔 때마다 |
| `validate-error` | `onValidateError` | `{ file, reason, code }` | 제한에 걸려 못 넣은 파일 |
| `upload-start` | `onUploadStart` | `{ id, file }` | 파일 하나 업로드 시작 |
| `upload-progress` | `onProgress` | `{ id, file, loaded, total, percent }` | 업로드 진행 중 |
| `upload-success` | `onSuccess` | `{ id, file, response, serverId, groupId }` | 파일 하나 성공 |
| `upload-error` | `onError` | `{ id, file, error }` | 파일 하나 실패 |
| `upload-complete` | `onComplete` | `{ results, groupId }` | 이번 업로드 전체 끝 |
| `group-id-change` | `onGroupIdChange` | `{ groupId }` | 그룹아이디가 정해지거나 새로 발급됨 |
| `remove-existing` | `onRemoveExisting` | `{ id, serverId, groupId, name }` | 서버 파일에 "삭제" 표시 |
| `restore-existing` | `onRestoreExisting` | `{ id, serverId, groupId, name }` | "삭제" 표시 되돌림 |
| `reorder` | `onReorder` | `{ files }` | 순서 변경(↑↓) |
| `height-change` | `onHeightChange` | `{ height }` | 손잡이로 높이 변경 |
| `file-download` | `onDownload` | `{ ids, files, url }` | 다운로드 직전 (`preventDefault()`로 막기) |
| `download-error` | `onDownloadError` | `{ ids, error }` | 다운로드 실패 |
| `file-meta-change` | `onMetaChange` | `{ id, serverId, groupId, name, category, categoryName, description }` | 문서종류·설명 변경 |
| `auth-error` | `onAuthError` | `{ status, phase }` | 401/403 — `phase`는 `upload` · `presign` · `download` |
| `upload-cancel` | `onCancel` | `{ id, file }` | 업로드 취소 (파일은 "신규"로 돌아감) |

### 9-4. 메서드

| 메서드 | 뜻 |
|---|---|
| `upload(options?)` | 새 파일·실패 파일 업로드. `{ modal, onProgress }`. 끝나면 `{ groupId, files }`를 돌려줌 |
| `retryFile(id)` | 실패한 파일 하나 다시 올리기 |
| `cancelUpload(id)` / `cancelAll()` | 업로드 취소 — 하나 / 전부 (→ 4-2) |
| `getOrder()` | 화면 순서대로 서버 파일 목록 `[{ id, serverId, sortOrder }]` (→ 4-7) |
| `isOrderChanged` / `clearOrderChanged()` | ↑↓로 순서를 바꿨는지 / 저장 후 초기화 |
| `setFileMeta(id, { category, description })` | 문서종류·설명 바꾸기 (코드를 쓰면 코드로) |
| `categoryName(code)` | 문서종류 코드 → 보이는 이름 |
| `getChangedMeta()` / `clearChangedMeta()` | 문서종류·설명을 바꾼 기존 파일 목록 / 비우기 (→ 4-4) |
| `validate(options?)` | 저장 전 검사 (→ 7-1) |
| `getSummary()` | 집계 값 한 번에 (→ 7-2) |
| `loadExisting(items)` | 기존 파일 불러오기 (→ 5-1) |
| `getFiles()` | 현재 목록 |
| `addFiles(files)` | 코드로 파일 넣기 (제한 검사 적용) |
| `removeFile(id)` | 지우기 — 서버 파일은 "삭제" 표시, 새 파일은 바로 제거 |
| `restoreFile(id)` | "삭제" 표시 되돌리기 |
| `deleteSelected()` | 그리드에서 체크한 것 지우기 |
| `deleteAll()` | 전체 지우기 (규칙은 `removeFile`과 같음) |
| `getRemovedExisting()` | "삭제" 표시한 서버 파일 목록 → 저장 때 서버에서 삭제 |
| `markSaved()` | 글 저장이 끝난 뒤 "저장된 상태"로 바꾸기 (→ 5-2) |
| `clearRemovedExisting()` | 위 목록 비우기 (삭제 처리 후). 화면에서도 빠짐 |
| `clear(options?)` | 화면 완전 초기화. 그룹아이디도 비움 (`{ keepGroupId: true }`면 남김) |
| `downloadFile(id)` | 파일 하나 다운로드 |
| `downloadSelected()` | 체크한 것(없으면 전체) 다운로드 |
| `getDownloadUrl(id)` | 다운로드 주소 |
| `FileUploadElement.uploadAll(els, options?)` | 여러 개 한꺼번에 업로드, 팝업 하나 (→ 8) |
| `FileUploadElement.validateAll(els, options?)` | 여러 개 한꺼번에 검사 (→ 8) |
| `FileUploadElement.formatBytes(n)` | 용량 글자로 (`"50MB"`) |

---

## 10. 알아둘 점

- **서버 검사는 필수**: 확장자·용량·권한은 화면 제한과 별개로 서버에서 다시 확인해야 합니다 (→ `server/README.md`).
- **로그인이 없는 화면**에서도 쓸 수 있습니다. 서버에서 세션으로 확인하는 방법은 `server/README.md`의 "로그인이 없는 화면에서 쓰기"에 있습니다.
- **인증 토큰**: `el.headers`는 지금 화면과 같은 서버, 그리고 `action`·`presign-endpoint`·`download-url`·`download-zip-url`에 적은 서버로만 보냅니다. 파일별 `downloadUrl`이 다른 서버를 가리키면 토큰 없이 받습니다.
- **파일명 정리**: 끝의 점·공백(`a.exe.`)과 글자 방향을 뒤집는 문자는 확장자를 속이는 데 쓰이므로 파일을 넣을 때 지웁니다.
- **CDN으로 쓸 때**: `@main`이나 `@latest` 말고 버전을 고정하세요(`@0.1.1`). 업데이트가 예고 없이 화면에 반영되는 것을 막습니다.
- **자동 테스트**: `npm install` 후 `npm test`로 돌립니다(크롬이나 엣지 필요). 컴포넌트와 래퍼를 확인하며, 실제 서버에 붙이기 전에는 업로드·다운로드·삭제를 한 번씩 직접 해 보세요.
- **분할 업로드(chunk)는 없습니다**: 아주 큰 파일이 필요하면 `el.uploader`에 직접 구현하세요.
- **폴더 끌어다 놓기**는 크롬·엣지·사파리·파이어폭스 최신 버전에서 됩니다. 폴더 선택 창(버튼으로 폴더 고르기)은 없습니다.
- **로그인 만료**: 서버가 401 대신 로그인 페이지(HTML)를 돌려줘도 실패로 처리하고 `auth-error`를 보냅니다.
- **보안 정책(CSP)**: 인라인 스타일을 막는 정책(`style-src 'self'`)에서도 동작합니다.
- **브라우저 기본 팝업(`<dialog>`)** 안에서 써도 진행률 팝업과 크게 보기가 위에 뜹니다.
- **브라우저**: 크롬 · 엣지 · 사파리 · 파이어폭스 최신 버전 (2023년 이후). IE11은 지원하지 않습니다.
- **Next.js · Nuxt**: 서버에서 import 해도 오류가 나지 않지만, 실제 화면은 브라우저에서 그려집니다.

## 라이선스

[MIT](LICENSE) © 2026 mintokit
