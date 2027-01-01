# 서버 예제 — 업로드 · 목록 · 다운로드 · ZIP · 삭제

`<file-upload>`는 화면 쪽만 담당합니다. 서버는 아래 **7개 API**만 맞추면 언어와 상관없이 붙습니다.
같은 규격으로 세 가지 구현을 넣어 두었습니다.

**목차**

- 구성과 실행
- 설정 — 1. 파일 저장 위치 · 2. 업로드 금지 확장자 · 3. 허용 확장자
- API 규격
- 화면 연결
- 서버에서 꼭 할 것
- 로그인이 없는 화면에서 쓰기
- 테이블 예시
- 실제로 쓰기 전에 바꿀 것

## 구성과 실행

| 폴더 | 스택 | 파일 |
|---|---|---|
| `java-spring/` | Spring Boot 3 (JSP 화면도 이 컨트롤러 그대로) | `FileController.java` |
| `python-fastapi/` | FastAPI | `main.py` · `config.json` · `requirements.txt` |
| `node-express/` | Express + multer + archiver | `server.js` · `config.json` · `package.json` |

**Spring** — 프로젝트에 `FileController.java`를 복사하고 패키지명만 맞춥니다.

**Python**
```bash
cd python-fastapi
pip install -r requirements.txt
uvicorn main:app --reload
```

**Node**
```bash
cd node-express
npm install
node server.js
```

**처음 실행하면 모든 요청이 `403`입니다.** 권한 확인(`checkAccess` / `check_access`)을 넣기 전에는 아무나 파일을 받거나 지울 수 있어서, 일부러 막아 두었습니다.
권한 확인을 넣기 전에 동작만 보려면 아래처럼 켭니다. **운영에서는 절대 켜지 마세요.**

| | 시험 모드 켜기 |
|---|---|
| Spring | `app.demo-no-auth: true` |
| Python · Node | 환경변수 `DEMO_NO_AUTH=1` (PowerShell: `$env:DEMO_NO_AUTH=1`) |

## 설정

코드를 고치지 않고 설정 파일로 바꿉니다. 지정하지 않으면 기본값을 씁니다.

### 1. 파일 저장 위치

기본값: `./uploads` (서버를 실행한 위치 기준). 폴더가 없으면 서버가 시작할 때 만듭니다.
웹 루트 밖(정적 파일로 바로 열리지 않는 곳)으로 잡으세요.

#### 1-1. Spring

`application.yml`
```yaml
app:
  upload-dir: /data/uploads
```

`application.properties`
```properties
app.upload-dir=/data/uploads
```

운영/개발 경로를 나누려면 프로필별 파일에 따로 적습니다.
```yaml
# application-dev.yml
app:
  upload-dir: C:/dev/uploads
---
# application-prod.yml
app:
  upload-dir: /data/uploads
```

실행할 때 바로 덮어쓸 수도 있습니다.
```bash
java -jar app.jar --app.upload-dir=/data/uploads
```

#### 1-2. Python (FastAPI) · Node (Express)

`config.json` (각 폴더의 `python-fastapi/config.json`, `node-express/config.json`)
```json
{
  "uploadDir": "/data/uploads"
}
```

환경변수로 덮어쓸 수도 있습니다. 적용 순서는 `환경변수 > config.json > 기본값`입니다.
```bash
UPLOAD_DIR=/data/uploads uvicorn main:app      # Python
UPLOAD_DIR=/data/uploads node server.js        # Node
```

### 2. 업로드 금지 확장자

기본값: 실행 파일·서버 스크립트·브라우저가 실행하는 문서 (`exe` `bat` `hta` `lnk` `js` `jsp` `php` `phtml` `html` `svg` `xml` 등).
전체 목록은 `config.json`(Spring은 `FileController.java`)에 있습니다.

콤마로 구분하고, 앞의 점(`.exe`)·대소문자·공백은 상관없습니다. 설정하면 기본값을 **대체**합니다(합치지 않음).

#### 2-1. Spring

`application.yml`
```yaml
app:
  blocked-ext: exe,bat,sh,jsp,php
```

`application.properties`
```properties
app.blocked-ext=exe,bat,sh,jsp,php
```

실행할 때 바로 덮어쓸 수도 있습니다.
```bash
java -jar app.jar --app.blocked-ext=exe,bat,sh,jsp,php
```

#### 2-2. Python (FastAPI) · Node (Express)

`config.json` — 문자열이나 배열 둘 다 됩니다.
```json
{
  "blockedExt": "exe,bat,sh,jsp,php"
}
```
```json
{
  "blockedExt": ["exe", "bat", "sh", "jsp", "php"]
}
```

환경변수로 덮어쓸 수도 있습니다. 적용 순서는 `환경변수 > config.json > 기본값`입니다.
```bash
BLOCKED_EXT=exe,bat,sh,jsp,php uvicorn main:app      # Python
BLOCKED_EXT=exe,bat,sh,jsp,php node server.js        # Node
```

### 3. 허용 확장자 (권장)

금지 목록은 새로운 위험 확장자가 나오면 빠질 수 있습니다. 받을 형식이 정해져 있으면 **이것만 허용**하는 편이 안전합니다.
비워 두면(기본값) 금지 목록만 적용합니다. 둘 다 적으면 허용 목록에 있고 금지 목록에 없는 것만 받습니다.

| | 설정 |
|---|---|
| Spring | `app.allowed-ext: pdf,hwp,hwpx,xlsx,docx,png,jpg` |
| Python · Node | `config.json`의 `"allowedExt": "pdf,hwp,hwpx,xlsx,docx,png,jpg"` 또는 환경변수 `ALLOWED_EXT` |

### 참고

- Python · Node의 설정 파일 경로를 바꾸려면 `CONFIG_FILE=/etc/myapp/config.json`처럼 지정합니다.
- 화면 쪽 `exclude` 속성에도 같은 목록을 넣어 두면, 사용자는 올리기 전에 바로 안내를 받고 서버는 우회 시도까지 막습니다.

## API 규격

| 기능 | 메서드 · 주소 | 요청 | 응답 |
|---|---|---|---|
| 업로드 | `POST /api/files` | multipart: `file`(파일), `groupId`·`category`·`description`·`sortOrder`(선택) | `{ id, groupId, name, size, category, description, sortOrder, downloadUrl }` |
| 목록 | `GET /api/files?groupId=…` | | 순서(`sortOrder`)대로 정렬된 배열 → 그대로 `loadExisting()` |
| 문서종류·설명 수정 | `PATCH /api/files/{id}` | JSON: `{ category?, description? }` | 수정된 파일 정보 |
| 순서 저장 | `PUT /api/files/order` | JSON: `{ ids: [13, 12, …] }` | `204` — 배열 순서대로 1, 2, 3 … |
| 다운로드 | `GET /api/files/{id}/download` | | 파일 본문 (`Content-Disposition: attachment`) |
| ZIP 다운로드 | `GET /api/files/zip?ids=1,2,3` | | ZIP 본문 (같은 이름은 `이름 (2).pdf`) |
| 삭제 | `DELETE /api/files/{id}` | | `204` |

- `groupId`가 없으면 서버가 새로 만들어 응답에 넣습니다. 컴포넌트는 그 값을 받아 다음 파일부터 같은 그룹으로 보냅니다.
- 응답 필드 이름이 다르면(예: `fileSn`, `atchFileId`) 서버를 고치지 말고 화면에서 `responseIdMapper`로 맞추면 됩니다.
- ZIP과 순서 저장은 한 번에 100개까지입니다. 같은 ID를 여러 번 보내면 한 번만 처리합니다.
- 오류는 `400`(빈 파일·용량 초과·금지 확장자·내용과 확장자가 다름·개수 초과), `404`(없는 파일)로 내려갑니다.
- 사유를 JSON의 `message`(또는 `detail`)에 넣으면 화면에 그대로 나옵니다. **Spring Boot는 기본값이 사유를 빼고 보내므로** `server.error.include-message: always`를 켜야 합니다. 이 설정은 다른 API의 예외 문구도 내보내니, 부담되면 `@ExceptionHandler(ResponseStatusException.class)`로 이 컨트롤러만 처리하세요.
- 로그인 만료는 `401`, 권한 없음은 `403`으로 내려 주세요. 화면이 `auth-error` 이벤트로 받아 재로그인 안내를 할 수 있습니다.
- 문서종류는 50자, 설명은 200자까지 저장합니다(넘으면 자름).

## 화면 연결

```html
<file-upload
  variant="grid" multiple
  action="/api/files"
  download-url="/api/files/{id}/download"
  download-zip-url="/api/files/zip"
  exclude=".exe,.bat,.cmd,.sh,.js,.jsp,.php"
></file-upload>

<script type="module">
  const el = document.querySelector('file-upload');
  const groupId = 'G-123'; // 수정 화면이면 기존 그룹ID
  el.groupId = groupId;
  el.loadExisting(await (await fetch('/api/files?groupId=' + groupId)).json());

  // 저장 버튼
  await el.upload();                                   // ① 새 파일 → POST /api/files
  const v = el.validate({ uploaded: true });           //    취소·실패한 파일이 있으면 멈춤
  if (!v.valid) return alert(v.message);

  const res = await fetch('/board/save', {             // ② 글 저장 — 파일 변경도 같은 요청에
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title, content,
      fileGrpId: el.groupId,
      deleteFileIds: el.getRemovedExisting().map((f) => f.serverId),
      fileOrder: el.getOrder().map((o) => o.serverId),
      changedMeta: el.getChangedMeta(),
    }),
  });
  if (res.ok) el.markSaved();                          // ③ 저장된 상태로 바꿈
</script>
```

**글 저장 API (서버)** — 한 트랜잭션 안에서:
1. 글 INSERT/UPDATE (`FILE_GRP_ID` 저장)
2. `deleteFileIds` → `DEL_YN='Y'` (물리 파일은 바로 지우지 않음)
3. `fileOrder` → `SORT_ORD` 1, 2, 3 …
4. `changedMeta` → `CATEGORY_CD`, `FILE_DESC`

파일 삭제를 업로드 뒤에 따로 부르지 않는 이유: 파일은 지워졌는데 글 저장이 실패하는 경우가 생기기 때문입니다. 같은 트랜잭션이면 글 저장이 실패할 때 삭제도 같이 취소됩니다.
위 API 표의 `DELETE` · `PATCH` · `PUT order`는 글 저장과 상관없이 바로 처리해야 하는 화면에서 쓰는 개별 API입니다.

토큰 인증(`Authorization` 헤더)을 쓰면 `el.headers = { Authorization: 'Bearer …' }`만 넣으면 됩니다.
업로드와 다운로드 모두 이 헤더를 붙여 요청합니다. 단, 다운로드 주소가 다른 서버(S3 등)면 토큰이 새지 않게 헤더를 빼고 요청합니다.
다른 서버에도 보내야 하면 그 서버 주소를 `download-url` 속성에 적으세요. 세션 쿠키 방식이면 따로 할 일이 없습니다.

## 서버에서 꼭 할 것

화면의 `accept`·`exclude`·`max-size`는 사용 편의일 뿐이고, 요청을 직접 만들면 얼마든지 우회됩니다.
예제 세 개는 1~4번과 6~7번을 이미 처리하고 있고, **5번은 직접 넣어야 합니다**(넣기 전에는 모두 `403`).

| | 항목 | 예제 | 내용 |
|---|---|---|---|
| 1 | 확장자 차단 · 용량 제한 | 처리됨 | 실행 파일·서버 스크립트(`.exe .jsp .php .sh` 등)를 막고 파일당 용량을 제한. 확장자는 **설정 → 2**에서 변경 |
| 2 | 저장 파일명은 UUID | 처리됨 | 사용자가 보낸 파일명은 표시용으로만 씀. 경로 조작(`../`) 차단 |
| 3 | 웹 루트 밖에 저장 | 설정 | 업로드 폴더가 정적 파일로 바로 열리지 않게. **설정 → 1**에서 위치 지정 |
| 4 | 다운로드는 `attachment` | 처리됨 | 브라우저가 HTML/SVG를 그 자리에서 실행하지 않게. 한글 파일명은 `filename*=UTF-8''…` |
| 5 | **권한 확인** | **직접 넣기** | 업로드·목록·다운로드·ZIP·삭제에서 "이 사용자가 이 그룹(게시글)에 접근할 수 있는지" 확인. 코드의 `checkAccess` / `check_access` 자리 |
| 6 | 파일명 정리 | 처리됨 | `a.exe.`(윈도우에서는 `a.exe`), 글자 방향을 뒤집어 확장자를 속이는 이름, `..\`가 든 이름을 정리 |
| 7 | 내용 확인 | 처리됨 | `pdf` `png` `jpg` `gif` `zip` `docx` `xlsx` `pptx` `hwpx`는 파일 앞부분이 확장자와 맞는지 확인. 바이러스 검사는 아니므로 필요하면 백신을 따로 연결 |

5번이 가장 흔한 사고입니다. 파일 ID만 바꿔서 남의 파일을 받거나 지울 수 있게 됩니다.

**상황에 따라 더 할 것**
- **PDF·이미지 미리보기 주소**(`url`)를 만들 때: `Content-Type`은 서버가 확장자를 보고 정하고(`application/pdf`, `image/png` 등), 업로드한 사람이 보낸 값을 그대로 쓰지 마세요. `X-Content-Type-Options: nosniff`도 붙입니다.
- **세션 쿠키로 로그인하는 서버**: 업로드·삭제 API에 CSRF 방어를 켜 두세요. Spring Security면 `el.headers = { 'X-CSRF-TOKEN': 토큰 }`으로 보냅니다.
- **업로드 횟수 제한**: 한 사람이 디스크를 채우지 못하게 사용자별 용량이나 횟수를 제한하세요.

## 로그인이 없는 화면에서 쓰기

비회원 문의·신청서처럼 로그인이 없는 화면에서도 쓸 수 있습니다. 화면(컴포넌트)은 그대로 두고 서버만 바꿉니다.
로그인 대신 **"이 파일을 올린 그 브라우저인지"를 세션으로 확인**합니다. 세션은 로그인하지 않아도 만들어집니다.

1. 첫 업로드는 누구나 할 수 있게 하고, 서버가 발급한 그룹ID를 세션에 적어 둡니다.
2. 그다음 추가·목록·다운로드·삭제는 세션에 적힌 그룹만 통과시킵니다.

### Spring

`FileController.java`에서 두 곳을 바꿉니다.
```java
// ① checkAccess 를 이렇게 바꿈
@Autowired private HttpSession session;   // jakarta.servlet.http.HttpSession

private void checkAccess(String groupId) {
    if (groupId == null) return;                                    // 첫 업로드는 누구나
    if (session.getAttribute("fileGrp:" + groupId) != null) return; // 이 브라우저가 올린 그룹
    throw new ResponseStatusException(HttpStatus.FORBIDDEN);
}

// ② upload() 에서 그룹ID를 새로 만드는 줄
if (gid.isEmpty()) {
    gid = UUID.randomUUID().toString();
    session.setAttribute("fileGrp:" + gid, true);
}
```

### Node (Express)

`npm install express-session` 후 `server.js`에서 세 곳을 바꿉니다.
```js
// ① const app = express(); 바로 아래
app.use(require('express-session')({
  secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }, // HTTPS 면 secure: true 추가
}));

// ② checkAccess 를 이렇게 바꿈
function checkAccess(req, groupId) {
  return groupId === null || !!req.session['fileGrp:' + groupId];
}

// ③ 업로드에서 const groupId = given || crypto.randomUUID(); 바로 아래
req.session['fileGrp:' + groupId] = true;
```
세션 저장소는 기본값이 메모리라 시험용입니다. 운영에서는 Redis 같은 저장소를 연결하세요.

### Python (FastAPI)

방법은 같습니다. Starlette의 `SessionMiddleware`를 넣고, 각 API에서 `request: Request`를 받아 `check_access`에 넘긴 뒤 `request.session`으로 확인합니다.

### 글을 저장한 뒤

화면에 따라 누가 볼 수 있는지가 달라집니다.

| 화면 | 업로드·삭제 | 목록·다운로드 |
|---|---|---|
| 비회원 문의·신청서 | 작성 중인 본인(세션)만. 접수되면 세션에서 그룹을 지워 막음 | 관리자만. 본인도 봐야 하면 접수번호와 비밀번호를 확인한 뒤 허용 |
| 공지사항 같은 공개 글 | 관리자만 | 누구나. 단, 공개된 글의 파일만 |

예제의 `checkAccess`는 보기와 수정을 구분하지 않습니다. 위처럼 둘의 권한이 다르면 보기용(목록·다운로드·ZIP)과 수정용(업로드·수정·순서·삭제)으로 나누세요.

### 비로그인 업로드에 꼭 더할 것

누구나 올릴 수 있어서 악용되기 쉽습니다. 아래는 예제에 들어 있지 않습니다(허용 확장자는 설정만 하면 됨).

- IP별 업로드 횟수와 전체 용량 제한, 필요하면 캡차
- **설정 → 3. 허용 확장자**로 받을 형식만 허용
- 글을 저장하지 않고 남은 파일은 하루 뒤 배치로 삭제 (→ 테이블 예시)

## 테이블 예시

파일 한 건이 한 행입니다. 같은 글의 파일은 `FILE_GRP_ID`(그룹아이디)가 같습니다. 컬럼명은 프로젝트 명명 규칙에 맞게 바꾸세요.

| 컬럼 | 타입 | 필수 | 설명 | 컴포넌트 |
|---|---|---|---|---|
| `FILE_ID` | VARCHAR(36) | PK | 파일아이디 | `id` (`serverId`) |
| `FILE_GRP_ID` | VARCHAR(36) | O | 그룹아이디 — 첫 업로드 때 서버가 발급 | `groupId` |
| `ORIG_FILE_NM` | VARCHAR(255) | O | 사용자가 올린 파일명 (표시용) | `name` |
| `STORED_FILE_NM` | VARCHAR(64) | O | 디스크 저장 이름 (UUID) | |
| `FILE_PATH` | VARCHAR(500) | O | 저장 폴더 (기본 경로 아래 상대경로) | |
| `FILE_EXT` | VARCHAR(20) | | 확장자 (소문자) | |
| `CONTENT_TYPE` | VARCHAR(100) | | MIME 타입 | |
| `FILE_SIZE` | BIGINT | O | 용량 (byte) | `size` |
| `CATEGORY_CD` | VARCHAR(50) | | 문서종류 (코드를 쓰면 `A` 같은 코드값) | `category` |
| `FILE_DESC` | VARCHAR(200) | | 설명 | `description` |
| `SORT_ORD` | INT | O | 표시 순서 | ↑↓ 순서 |
| `FILE_STS_CD` | VARCHAR(10) | O | `TEMP`(업로드만) / `DONE`(글 저장으로 확정) | |
| `DEL_YN` | CHAR(1) | O | 삭제 여부 | 삭제 표시 → 저장 시 `Y` |
| `DOWN_CNT` | INT | | 다운로드 횟수 | |
| `REG_ID` · `REG_DT` · `UPD_ID` · `UPD_DT` | | | 등록·수정 정보 | |

```sql
CREATE TABLE ATCH_FILE (
  FILE_ID         VARCHAR(36)  NOT NULL,
  FILE_GRP_ID     VARCHAR(36)  NOT NULL,
  ORIG_FILE_NM    VARCHAR(255) NOT NULL,
  STORED_FILE_NM  VARCHAR(64)  NOT NULL,
  FILE_PATH       VARCHAR(500) NOT NULL,
  FILE_EXT        VARCHAR(20),
  CONTENT_TYPE    VARCHAR(100),
  FILE_SIZE       BIGINT       NOT NULL,
  CATEGORY_CD     VARCHAR(50),
  FILE_DESC       VARCHAR(200),
  SORT_ORD        INT          NOT NULL DEFAULT 0,
  FILE_STS_CD     VARCHAR(10)  NOT NULL DEFAULT 'TEMP',
  DEL_YN          CHAR(1)      NOT NULL DEFAULT 'N',
  DOWN_CNT        INT          NOT NULL DEFAULT 0,
  REG_ID          VARCHAR(50)  NOT NULL,
  REG_DT          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UPD_ID          VARCHAR(50),
  UPD_DT          DATETIME,
  PRIMARY KEY (FILE_ID)
);
CREATE INDEX IX_ATCH_FILE_01 ON ATCH_FILE (FILE_GRP_ID, DEL_YN, SORT_ORD);
```

Oracle이면 `VARCHAR` → `VARCHAR2`, `BIGINT`/`INT` → `NUMBER`, `DATETIME` → `DATE`, `CURRENT_TIMESTAMP` → `SYSDATE`.

API 필드 이름을 컬럼에 맞추고 싶으면 서버를 고치지 말고 화면에서 `field-group-id="fileGrpId"`처럼 정하면 됩니다 (메인 README 4-4).

| 시점 | 처리 |
|---|---|
| 파일 업로드 | INSERT, `FILE_STS_CD='TEMP'` |
| 글 저장 (같은 트랜잭션) | 그룹의 `TEMP` → `DONE` · 삭제 표시 → `DEL_YN='Y'` · 바뀐 문서종류·설명 UPDATE · 화면 순서대로 `SORT_ORD` UPDATE |
| 목록 | `WHERE FILE_GRP_ID=? AND DEL_YN='N' AND FILE_STS_CD='DONE' ORDER BY SORT_ORD` |
| 배치 (매일) | 하루 지난 `TEMP` → 디스크 파일과 행 삭제 (글 저장 안 된 고아 파일 정리) |

## 실제로 쓰기 전에 바꿀 것

1. **파일 정보 저장**: 세 예제 모두 파일 정보를 메모리(`FILES`)에 둡니다. 서버를 재시작하면 목록이 사라지니 위 **테이블 예시**로 바꾸세요. 코드에 `TODO: DB`로 표시돼 있습니다.
2. **권한 확인**: 위 5번(로그인이 없으면 **로그인이 없는 화면에서 쓰기**). 넣은 뒤 시험 모드(`demo-no-auth` / `DEMO_NO_AUTH`)가 꺼져 있는지 확인하세요.
3. **용량 제한**: 파일당 20MB로 코드에 들어 있습니다(`MAX_SIZE`). Spring은 `spring.servlet.multipart.max-file-size`도 같이 맞추세요.
