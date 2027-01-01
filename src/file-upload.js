/**
 * <file-upload> — 프레임워크 무관 파일 업로드 웹 컴포넌트
 *
 * 빌드 과정 없이 그대로 동작합니다. HTML/JSP는 스크립트 태그 하나만 넣으면 되고,
 * React/Vue에서는 커스텀 엘리먼트로 직접 쓰거나 각 프레임워크용 얇은 래퍼를 통해 씁니다.
 *
 * 사용 예:
 *   <script type="module" src="/path/to/file-upload.js"></script>
 *   <file-upload
 *     name="attachments"
 *     multiple
 *     accept=".jpg,.png,.pdf"
 *     max-size="5242880"
 *     max-files="5"
 *     preview
 *     mode="multipart"
 *     action="/api/upload"
 *     auto-upload
 *   ></file-upload>
 *
 * 속성(Attribute):
 *   name          form field 이름 (기본: "file")
 *   multiple      다중 선택 허용 (boolean attribute)
 *   accept        허용 확장자/마임타입 콤마 목록. 예: ".jpg,.png,image/*"
 *   exclude       막을 확장자/마임타입 콤마 목록 (accept보다 우선). 예: ".exe,.bat,.sh,application/x-msdownload"
 *   max-size      파일당 최대 용량(byte)
 *   max-files     최대 파일 개수 (multiple일 때)
 *   preview       이미지 파일에 썸네일 미리보기 표시 여부 (boolean attribute)
 *   resizable     아래쪽 손잡이를 끌어서 높이 조절 (boolean). 더블클릭하면 처음 높이로. 놓을 때 height-change 이벤트
 *   min-height / max-height  resizable 범위 (예: "160px"). 없으면 제한 없음
 *   height        컴포넌트 전체 높이(예: "320px"). 절대 늘어나지 않고 목록만 스크롤. 카드형은 높이에 맞춰 타일 크기 자동 축소
 *   preview-mode  "hover"(기본, 마우스를 올리면 확대) | "modal"(누르면 팝업으로 크게, ←/→·ESC)
 *   mode          "multipart" | "presigned" | "manual" (기본: action/presign-endpoint 유무로 자동 판단)
 *   action        mode=multipart일 때 업로드할 URL
 *   method        mode=multipart일 때 HTTP 메서드 (기본 POST)
 *   presign-endpoint  mode=presigned일 때, 업로드용 서명 URL을 받아오는 엔드포인트
 *   auto-upload   파일 추가 즉시 업로드 시작 (boolean attribute). 없으면 upload() 수동 호출 필요
 *   disabled      비활성화 (boolean attribute)
 *   readonly      수정불가 (boolean). editable="false" 와 같음. 첨부·삭제·순서 변경·드래그를 막고 목록 보기·미리보기·다운로드만
 *   download-url  파일 다운로드 주소 템플릿. {id}=서버 파일ID, {groupId}=그룹ID. 예: "/api/files/{id}/download"
 *                 지정하면 파일명 클릭·타일 다운로드 버튼·그리드 다운로드 버튼이 켜짐
 *   categories    문서종류 선택지 → 파일마다 선택칸, 업로드 때 category 로 전송
 *                 "계약서,견적서" = 보이는 이름 그대로 저장 / "A:계약서,B:견적서" = 계약서로 보이고 A 로 저장
 *                 코드 목록 배열도 됨: el.categories = [{ code: 'A', name: '계약서' }] (속성에는 JSON 문자열로)
 *   category-keys 코드 목록의 키 이름이 code/name 이 아닐 때. 예: "cd,cdNm"
 *   category-required  문서종류 필수 (validate 에서 검사)
 *   describe      파일마다 설명 입력칸 (그리드형). 업로드 때 description 으로 전송
 *   category-label / describe-label  열 제목 (기본 "문서종류" / "설명")
 *   field-group-id / field-category / field-description  서버와 주고받는 필드 이름 (기본 groupId / category / description)
 *   locale        언어: ko(기본) | en | ja | zh | auto(화면의 lang 속성). 전체는 FileUploadElement.locale = 'en'
 *   max-concurrent  동시에 올리는 파일 수 (기본 3). 나머지는 "대기"로 줄 섬
 *   no-duplicate  이름·용량이 같은 파일을 두 번 넣지 못하게 함
 *   field-sort-order  업로드 때 보내는 순서 필드 이름 (기본 sortOrder). form-order-name 은 form 전송 시 순서(파일 ID 콤마)
 *   upload-timeout  보내는 중에 N초 동안 진행이 없으면 업로드 실패 처리
 *   response-timeout  다 보낸 뒤 서버 응답을 기다리는 최대 시간(초). 없으면 계속 기다림
 *   form-name     <form> 안에서 일반 전송 시 그룹아이디를 이 이름으로 실음. form-delete-name 은 삭제 표시한 파일 ID(콤마)
 *   download-zip-url  여러 개를 한 번에 받을 ZIP 주소 템플릿. 선택한 ID가 ?ids=1,2,3 으로 붙음. 예: "/api/files/zip"
 *                 없으면 여러 개 선택 시 한 개씩 차례로 받음
 *
 * JS 프로퍼티(복잡한 값은 속성 대신 프로퍼티로 설정):
 *   el.headers = { Authorization: 'Bearer ...' }       // 모든 요청에 추가할 헤더 (다운로드에도 적용)
 *   el.uploader = async (fileItem, onProgress) => {...} // mode와 무관하게 직접 업로드 로직을 넣고 싶을 때
 *   el.downloader = async (fileItem) => {...}          // 다운로드를 직접 처리하고 싶을 때 (지정하면 다운로드 기능이 켜짐)
 *   el.presignRequestBuilder = (file) => ({ filename, contentType, size }) // presign 요청 바디 커스터마이즈
 *
 * 공개 메서드:
 *   el.getFiles()        현재 파일 목록(FileItem[]) 반환
 *   el.addFiles(fileList) 프로그래밍 방식으로 파일 추가 (검증 통과분만 반영)
 *   el.removeFile(id)    특정 파일 제거
 *   el.markSaved()       글 저장이 끝난 뒤 호출. 지금 화면을 "저장된 상태"로 만듦 (isDirty 가 false 가 됨)
 *   el.clear()           전체 초기화 (그룹아이디까지). 같은 글을 다시 불러올 거면 clear({ keepGroupId: true })
 *   el.upload()          대기 중인 파일 업로드 시작 (auto-upload 꺼져 있을 때 수동 트리거)
 *   el.downloadFile(id)  파일 하나 다운로드 (아직 업로드 안 한 새 파일은 브라우저에 있는 원본을 그대로 저장)
 *   el.downloadSelected() 그리드에서 체크한 파일 다운로드 (체크가 없으면 전체)
 *   el.getDownloadUrl(id) 다운로드 주소 문자열 (없으면 null)
 *
 * 이벤트(CustomEvent, 모두 bubbles:true, composed:true):
 *   files-change      { files: FileItem[] }            파일 목록이 바뀔 때마다
 *   validate-error    { file, reason }                 검증 실패로 추가되지 못한 파일
 *   upload-start      { id, file }
 *   upload-progress   { id, file, loaded, total, percent }
 *   upload-success    { id, file, response }
 *   upload-error      { id, file, error }
 *   upload-complete   { results: FileItem[] }           전체 업로드 큐가 끝났을 때
 *   file-download     { ids, files, url }               다운로드 직전. preventDefault() 하면 기본 다운로드를 막음 (cancelable)
 *   download-error    { ids, error }                    다운로드 실패
 *   file-meta-change  { id, serverId, category, description } 문서종류·설명을 바꿨을 때
 *   auth-error        { status, phase }                 401/403 (로그인 만료·권한 없음). 재로그인 안내에 사용
 *   upload-cancel     { id, file }                      업로드 취소 (cancelUpload / cancelAll / ✕ 버튼 / 팝업 취소)
 *
 * 그 밖에: 폴더를 끌어다 놓으면 안의 파일을 꺼내 넣고, Ctrl+V 로 캡처 이미지·파일을 붙여넣을 수 있음.
 * 0바이트 파일은 막음. 실패한 파일은 ↻ 버튼(retryFile)으로 다시 올림. PDF는 아이콘을 누르면 미리보기(preview 속성)
 *
 * FileItem 구조:
 *   { id, file, status: 'pending'|'uploading'|'success'|'error', progress, previewUrl, error, response }
 */

const DEFAULT_STYLE = `
  :host {
    display: block;
    --fu-accent: #3182f6;
    --fu-accent-soft: #e8f3ff;
    --fu-accent-fg: #ffffff;
    --fu-text: #191f28;
    --fu-text-2: #4e5968;
    --fu-muted: #8b95a1;
    --fu-faint: #b0b8c1;
    --fu-border: #e5e8eb;
    --fu-border-active: var(--fu-accent);
    --fu-line: #f2f4f6;
    --fu-fill: #f2f4f6;
    --fu-fill-hover: #e8ebed;
    --fu-bg: #ffffff;
    --fu-bg-hover: #f9fafb;
    --fu-surface: #f9fafb;
    --fu-error: #f04452;
    --fu-error-soft: #ffeef0;
    --fu-success: #03b26c;
    --fu-success-soft: #e5f8ef;
    --fu-warn: #f97316;
    --fu-warn-soft: #fff1e6;
    --fu-radius: 16px;
    --fu-radius-sm: 10px;
    --fu-progress-bg: #e5e8eb;
    --fu-progress-fill: var(--fu-accent);
    --fu-shadow: 0 1px 2px rgba(0, 27, 55, .04);
    --fu-shadow-md: 0 8px 24px rgba(0, 27, 55, .10);
    --fu-font: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont,
      "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
    font-family: var(--fu-font);
    color: var(--fu-text);
    font-size: 14px;
    letter-spacing: -0.01em;
    line-height: 1.5; text-align: start; text-transform: none; word-spacing: normal; white-space: normal;
    -webkit-font-smoothing: antialiased;
  }
  :host { position: relative; }
  :host([disabled]) { opacity: .5; pointer-events: none; }
  :host(:disabled) { opacity: .5; pointer-events: none; } /* <fieldset disabled> 안 */

  /* 수정불가(readonly / editable="false"): 첨부·삭제·순서 버튼과 드롭 안내를 숨기고 보기·다운로드만 */
  .ro [data-edit] { display: none !important; }
  .panel.ro, .panel.ro:hover { border-style: solid; border-color: var(--fu-border); }
  .panel.ro .drop-row { cursor: default; padding: 24px 16px; }
  .panel.ro .drop-row:hover { background: transparent; }
  .panel.ro .drop-icon, .panel.ro .drop-sub { display: none; }
  .panel.ro .drop-text { font-size: 13px; font-weight: 500; color: var(--fu-muted); }
  .grid-root.ro .grid-empty { padding: 22px 16px; gap: 8px; }
  .grid-root.ro .grid-empty-icon { width: 36px; height: 36px; }
  .grid-root.ro .grid-empty-icon svg { width: 18px; height: 18px; }
  .grid-root.ro.no-chk .c-chk,
  .grid-root.ro.no-status .c-status,
  .panel.ro.no-status .file-tile-meta { display: none; }

  /* resizable: 아래쪽 가장자리를 끌어서 높이 조절 */
  .resize-handle {
    display: none; position: absolute; left: 0; right: 0; bottom: -6px; height: 12px; z-index: 5;
    align-items: center; justify-content: center; cursor: ns-resize; touch-action: none;
  }
  :host([resizable]) .resize-handle { display: flex; }
  .resize-handle[hidden] { display: none !important; }
  .resize-handle::before {
    content: ""; width: 36px; height: 4px; border-radius: 999px;
    background: #d1d6db; box-shadow: 0 0 0 3px var(--fu-bg);
    transition: background-color .15s ease, width .15s ease;
  }
  .resize-handle:hover::before, .resize-handle.active::before { background: var(--fu-accent); width: 52px; }
  * { box-sizing: border-box; }
  button { font: inherit; letter-spacing: inherit; }
  @media (prefers-reduced-motion: reduce) {
    * { animation: none !important; transition: none !important; }
  }
  input[type="file"] { display: none; }

  /* ===== variant="cards" ===== */
  .panel {
    border: 1.5px dashed #d1d6db;
    border-radius: var(--fu-radius);
    background: var(--fu-bg);
    padding: 8px;
    transition: border-color .2s ease, background-color .2s ease;
  }
  .panel:hover { border-color: color-mix(in srgb, var(--fu-accent) 55%, #d1d6db); }
  .panel.dragging {
    border-style: solid;
    border-color: var(--fu-accent);
    background: var(--fu-accent-soft);
  }

  .drop-row {
    cursor: pointer;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    padding: 34px 16px 32px;
    border-radius: calc(var(--fu-radius) - 6px);
    outline: none;
    transition: background-color .2s ease;
  }
  .drop-row:hover { background: var(--fu-surface); }
  .drop-row:focus-visible { box-shadow: 0 0 0 3px color-mix(in srgb, var(--fu-accent) 30%, transparent); }
  .drop-icon {
    width: 48px; height: 48px; margin: 0 auto 14px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--fu-accent-soft); color: var(--fu-accent);
    transition: transform .2s ease;
  }
  .drop-icon svg { width: 24px; height: 24px; }
  .panel.dragging .drop-icon { transform: translateY(-3px) scale(1.05); }
  .drop-text { font-size: 15px; font-weight: 600; color: var(--fu-text); }
  .drop-text b { color: var(--fu-accent); font-weight: 700; }
  .drop-sub { font-size: 12.5px; color: var(--fu-muted); margin-top: 6px; }

  /* 파일이 있으면 안내문구는 숨기고, 타일 끝의 "+" 타일과 하단 요약 줄로 대신함 */
  .drop-row.compact { display: none; }

  /* 타일: 왼쪽→오른쪽으로 흐르다가 폭이 차면 다음 줄 */
  .file-list { display: flex; flex-wrap: wrap; gap: 8px; padding: 2px; }
  .file-list:empty { display: none; }

  /* 파일 추가용 "+" 타일 */
  .add-tile {
    width: 124px; min-height: 150px; padding: 0; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    border: 1.5px dashed #d1d6db; border-radius: 14px; background: transparent;
    color: var(--fu-muted); font-size: 12.5px; font-weight: 600;
    transition: border-color .15s ease, color .15s ease, background-color .15s ease;
  }
  .add-tile:hover { border-color: var(--fu-accent); color: var(--fu-accent); background: var(--fu-accent-soft); }
  .add-tile:focus-visible { outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--fu-accent) 30%, transparent); }
  .add-tile-icon {
    width: 36px; height: 36px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--fu-fill); transition: background-color .15s ease;
  }
  .add-tile:hover .add-tile-icon { background: #fff; }
  .add-tile-icon svg { width: 18px; height: 18px; }

  /* 타일이 2줄을 넘어가면 작은 타일로 (dense) */
  .file-list.dense { gap: 6px; }
  .file-list.dense .file-tile { width: 96px; padding: 12px 6px 10px; border-radius: 12px; }
  .file-list.dense .file-icon { width: 40px; height: 40px; }
  .file-list.dense .file-icon svg { width: 18px; height: 18px; }
  .file-list.dense .file-thumb { width: 66px; height: 40px; border-radius: 8px; }
  .file-list.dense .file-tile-name { margin-top: 8px; font-size: 11.5px; -webkit-line-clamp: 1; }
  .file-list.dense .file-tile-size { font-size: 11px; }
  .file-list.dense .file-tile-meta { margin-top: 6px; }
  .file-list.dense .status-pill { height: 20px; padding: 0 6px; font-size: 11px; }
  .file-list.dense .file-tile-remove { width: 20px; height: 20px; top: 5px; right: 5px; }
  .file-list.dense .file-tile-remove svg { width: 11px; height: 11px; }
  .file-list.dense .file-tile-progress { left: 10px; right: 10px; bottom: 5px; }
  .file-list.dense .add-tile { width: 96px; min-height: 0; border-radius: 12px; font-size: 12px; }
  .file-list.dense .add-tile-icon { width: 30px; height: 30px; }
  .file-list.dense .add-tile-icon svg { width: 16px; height: 16px; }

  /* 지정한 height가 작을 때: 아주 작은 타일 (mini) — 크기 줄은 숨김 */
  .file-list.mini { gap: 6px; }
  .file-list.mini .file-tile { width: 84px; padding: 10px 5px 8px; border-radius: 10px; }
  .file-list.mini .file-icon { width: 32px; height: 32px; }
  .file-list.mini .file-icon svg { width: 15px; height: 15px; }
  .file-list.mini .file-thumb { width: 56px; height: 32px; border-radius: 6px; }
  .file-list.mini .file-tile-name { margin-top: 6px; font-size: 11px; -webkit-line-clamp: 1; }
  .file-list.mini .file-tile-size { display: none; }
  .file-list.mini .file-tile-meta { margin-top: 5px; }
  .file-list.mini .status-pill { height: 18px; padding: 0 5px; font-size: 10.5px; border-radius: 5px; }
  .file-list.mini .file-tile-remove { width: 18px; height: 18px; top: 4px; right: 4px; }
  .file-list.mini .file-tile-remove svg { width: 10px; height: 10px; }
  .file-list.mini .file-tile-progress { left: 8px; right: 8px; bottom: 3px; }
  .file-list.mini .add-tile { width: 84px; min-height: 0; border-radius: 10px; font-size: 11px; gap: 5px; }
  .file-list.mini .add-tile-icon { width: 24px; height: 24px; }
  .file-list.mini .add-tile-icon svg { width: 13px; height: 13px; }

  /* height 속성: 컴포넌트 전체를 그 높이로 고정. 헤더·하단 줄은 그대로, 목록만 안에서 스크롤 */
  :host([height]) .panel { display: flex; flex-direction: column; overflow: hidden; }
  :host([height]) .panel .file-list { flex: 1 1 auto; min-height: 0; overflow-y: auto; align-content: flex-start; }
  :host([height]) .panel .drop-row:not(.compact) { flex: 1 1 auto; justify-content: center; padding: 12px 16px; min-height: 0; }
  :host([height]) .panel .rejected-list,
  :host([height]) .panel .cards-footer { flex: none; }
  :host([height]) .grid-root:not(.expanded) { display: flex; flex-direction: column; }
  :host([height]) .grid-root .grid-header,
  :host([height]) .grid-root .grid-footer,
  :host([height]) .grid-root .rejected-list { flex: none; }
  :host([height]) .grid-root .grid-table-wrap { flex: 1 1 auto; min-height: 0; }
  .grid-root .rejected-list { margin: 0; padding: 0 16px 10px; }
  .panel[hidden], .grid-root[hidden] { display: none !important; }

  /* 카드형 하단 요약 줄 (그리드형 하단과 같은 구성) */
  .cards-footer {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 16px;
    margin-top: 8px; padding: 10px 8px 4px; border-top: 1px solid var(--fu-line);
    font-variant-numeric: tabular-nums;
  }
  .cards-footer[hidden] { display: none; }
  .file-tile {
    position: relative;
    width: 124px;
    display: flex; flex-direction: column; align-items: center;
    padding: 16px 8px 14px;
    border-radius: 14px;
    background: var(--fu-surface);
    transition: background-color .15s ease, transform .15s ease;
  }
  /* 타일마다 쌓임 맥락을 따로 둬서, 확대된 썸네일 위로 "옆 타일"의 버튼이 튀어나오지 않게 함 */
  .file-tile { z-index: 0; }
  .file-tile:hover { background: var(--fu-fill); z-index: 2; }
  .file-tile.error { background: var(--fu-error-soft); }
  .file-tile.removed .file-thumb,
  .file-tile.removed .file-icon { filter: grayscale(1); opacity: .45; }
  .file-tile.removed .file-tile-name { color: var(--fu-faint); text-decoration: line-through; }

  .file-icon { width: 56px; height: 56px; border-radius: 50%; flex: none; }
  /* 이미지 미리보기: 잘리지 않게 전체(contain)를 보여주고, 남는 여백은 옅은 배경으로 */
  .file-thumb {
    width: 84px; height: 56px; border-radius: 10px; flex: none;
    object-fit: contain; display: block;
    background: var(--fu-fill);
    box-shadow: 0 0 0 1px rgba(0, 27, 55, .06);
    position: relative; cursor: zoom-in;
    transition: transform .2s ease, box-shadow .2s ease;
  }
  /* preview-mode="hover"(기본): 마우스를 올리면 크게 / "modal": 누르면 팝업 */
  /* 확대 이미지는 스크롤 영역에 잘리지 않도록 document.body 쪽에 따로 띄움(_showHoverPreview) */
  .file-thumb:hover, .grid-filename-thumb:hover { box-shadow: 0 0 0 2px var(--fu-accent); }
  .file-icon {
    display: flex; align-items: center; justify-content: center;
    background: color-mix(in srgb, var(--tone) 12%, white);
    color: var(--tone);
  }
  .file-icon svg { width: 24px; height: 24px; }

  .file-tile-name {
    margin-top: 10px;
    font-size: 12.5px; font-weight: 600; color: var(--fu-text); text-align: center; width: 100%;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; overflow-wrap: anywhere; line-height: 1.35;
  }
  /* 파일명이 1줄/2줄이어도 같은 줄 타일끼리 크기·상태 칩 위치가 맞도록 아래로 붙임 */
  .file-tile-size { margin-top: auto; padding-top: 2px; font-size: 11.5px; color: var(--fu-muted); font-variant-numeric: tabular-nums; }
  .file-tile-meta { margin-top: 8px; display: flex; justify-content: center; align-items: center; gap: 4px; }
  .file-tile-cat { margin-top: 6px; width: 100%; }
  .file-tile-error {
    margin-top: 6px; width: 100%; text-align: center; font-size: 11px; line-height: 1.35; color: var(--fu-error);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere;
  }
  .file-list.mini .file-tile-error { display: none; }
  .tile-cat { height: 24px; font-size: 11.5px; padding: 0 20px 0 7px; background-position: right 6px center; }
  .file-tile-cat .meta-text { text-align: center; font-size: 11.5px; }
  .file-list.dense .tile-cat, .file-list.mini .tile-cat { height: 22px; font-size: 11px; }

  .file-tile-progress {
    position: absolute; left: 12px; right: 12px; bottom: 7px;
    height: 3px; border-radius: 999px; background: var(--fu-progress-bg); overflow: hidden;
  }
  .file-tile-progress-fill {
    height: 100%; border-radius: 999px; background: var(--fu-progress-fill);
    transition: width .25s ease;
  }
  .file-tile-progress-fill.uploading { animation: fu-pulse 1.3s ease-in-out infinite; }
  @keyframes fu-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .6; } }

  /* 삭제/되돌리기 버튼: 타일 안쪽 모서리, 항상 보이고 썸네일 확대보다 위 */
  .file-tile-remove {
    position: absolute; top: 6px; right: 6px; z-index: 8;
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 50%; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    background: rgba(25, 31, 40, .38); color: #fff;
    transition: background-color .15s ease, transform .15s ease;
  }
  .file-tile-remove svg { width: 12px; height: 12px; }
  .file-tile-remove:hover { background: var(--fu-error); transform: scale(1.08); }
  .file-tile-remove.undo { background: var(--fu-accent); }
  .file-tile-remove.undo:hover { background: color-mix(in srgb, var(--fu-accent) 85%, black); }

  /* 다운로드: 타일 왼쪽 위 버튼(마우스를 올렸을 때만) + 파일명 클릭 */
  .file-tile-download {
    position: absolute; top: 6px; left: 6px; z-index: 8;
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 50%; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    background: var(--fu-accent-soft); color: var(--fu-accent);
    opacity: 0; transition: opacity .15s ease, background-color .15s ease, color .15s ease;
  }
  .file-tile:hover .file-tile-download, .file-tile-download:focus-visible { opacity: 1; }
  .file-tile-download:hover { background: var(--fu-accent); color: #fff; }
  .file-tile-download svg { width: 12px; height: 12px; }
  .file-list.dense .file-tile-download { width: 20px; height: 20px; top: 5px; left: 5px; }
  .file-list.mini .file-tile-download { width: 18px; height: 18px; top: 4px; left: 4px; }
  .file-list.mini .file-tile-download svg { width: 10px; height: 10px; }
  .dl-link { cursor: pointer; }
  .dl-link:hover { color: var(--fu-accent); text-decoration: underline; text-underline-offset: 2px; }

  /* ===== 상태 칩 (카드형·그리드형 공통) ===== */
  .status-pill {
    display: inline-flex; align-items: center; justify-content: center;
    height: 22px; padding: 0 8px; border-radius: 6px;
    font-size: 11.5px; font-weight: 600; line-height: 1; white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .status-pill.added { color: var(--fu-accent); background: var(--fu-accent-soft); }
  .status-pill.existing { color: var(--fu-text-2); background: var(--fu-fill); }
  .status-pill.uploading { color: var(--fu-warn); background: var(--fu-warn-soft); }
  .status-pill.queued { color: var(--fu-muted); background: var(--fu-fill); }
  .status-pill.success { color: var(--fu-success); background: var(--fu-success-soft); }
  .status-pill.error { color: var(--fu-error); background: var(--fu-error-soft); }
  .status-pill.removed { color: var(--fu-error); background: var(--fu-error-soft); }

  .rejected-list { margin-top: 8px; display: grid; gap: 6px; }
  .rejected-list:empty, .rejected-list[hidden] { display: none; }
  .rejected-item {
    font-size: 12.5px; color: var(--fu-error); background: var(--fu-error-soft);
    border-radius: var(--fu-radius-sm); padding: 9px 10px 9px 12px;
    display: flex; align-items: center; gap: 8px;
  }
  .rejected-item svg { width: 14px; height: 14px; flex: none; }
  .rejected-item span { flex: 1; min-width: 0; }
  .rejected-item button {
    flex: none; background: none; border: none; color: inherit; cursor: pointer;
    display: flex; opacity: .6; padding: 3px; border-radius: 6px;
  }
  .rejected-item button:hover { opacity: 1; background: color-mix(in srgb, var(--fu-error) 12%, transparent); }
  .rejected-item button svg { width: 12px; height: 12px; }

  /* ===== variant="grid" ===== */
  .grid-root {
    border: 1px solid var(--fu-border);
    border-radius: var(--fu-radius);
    background: var(--fu-bg);
    overflow: hidden;
  }
  .grid-root.expanded {
    position: fixed; inset: 24px; z-index: 2147483000;
    box-shadow: 0 24px 64px rgba(0, 27, 55, .3);
    display: flex; flex-direction: column;
  }
  .grid-root:not(.expanded) { position: relative; }
  /* 드래그 중: 표 위에 덮는 오버레이로 테두리+안내를 그려서 표 배경에 가려지지 않게 함 */
  .grid-drop-hint {
    position: absolute; inset: 0; z-index: 4; border-radius: inherit; pointer-events: none;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    background: color-mix(in srgb, var(--fu-accent-soft) 95%, transparent);
    box-shadow: inset 0 0 0 2px var(--fu-accent);
    color: var(--fu-accent); font-size: 14px; font-weight: 600;
    opacity: 0; transition: opacity .15s ease;
  }
  .grid-drop-hint svg { width: 28px; height: 28px; }
  .grid-root.dragging .grid-drop-hint { opacity: 1; }

  .grid-header { padding: 10px 12px 10px 16px; }
  .grid-header-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .grid-title .req { color: var(--fu-error); margin-left: -2px; }
  .grid-title {
    display: flex; align-items: center; gap: 6px;
    font-size: 14px; font-weight: 700; color: var(--fu-text);
    flex: none; white-space: nowrap;
  }

  .grid-toolbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
  /* 툴바: 배경 없는 작은 텍스트 버튼 + 호버 시에만 옅은 배경, 첨부만 옅은 파란색으로 강조 */
  .grid-toolbar { gap: 2px; }
  .gbtn {
    height: 28px; padding: 0 8px; border: none; border-radius: 7px; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 4px;
    font-size: 12.5px; font-weight: 500; color: var(--fu-text-2); background: transparent;
    transition: background-color .15s ease, color .15s ease, opacity .15s ease;
  }
  .gbtn svg { width: 14px; height: 14px; flex: none; }
  .gbtn:hover:not(:disabled) { background: var(--fu-fill); color: var(--fu-text); }
  .gbtn:disabled { opacity: .35; cursor: not-allowed; }
  .gbtn.danger:hover:not(:disabled) { background: var(--fu-error-soft); color: var(--fu-error); }
  .gbtn.primary {
    margin-left: 6px; padding: 0 10px 0 8px;
    font-weight: 600; color: var(--fu-accent); background: var(--fu-accent-soft);
  }
  .gbtn.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--fu-accent) 16%, white); color: var(--fu-accent); }
  .gbtn.icon { width: 28px; padding: 0; color: var(--fu-muted); }
  .gbtn-sep { width: 1px; height: 14px; background: var(--fu-border); margin: 0 4px; }
  .gbtn[hidden] { display: none; }

  /* 그리드 폭이 좁으면 버튼 이름을 짧게, 더 좁으면 제목과 버튼을 두 줄로 (컨테이너 쿼리) */
  .grid-root { container-type: inline-size; }
  .lbl-short { display: none; }
  @container (max-width: 560px) {
    .lbl-long { display: none; }
    .lbl-short { display: inline; }
    .grid-table th.c-no, .grid-table td.c-no { width: 36px; }
  }
  @container (max-width: 400px) {
    .grid-header-top { flex-wrap: wrap; row-gap: 6px; }
    .grid-toolbar { width: 100%; flex-wrap: nowrap; justify-content: flex-start; margin-left: -8px; }
    .gbtn-sep, .gbtn[data-act="expand"] { display: none; }
    .gbtn.primary { margin-left: auto; }
    .grid-table th.c-no, .grid-table td.c-no { display: none; }
  }

  .grid-table-wrap { overflow: auto; flex: 1; border-top: 1px solid var(--fu-line); transition: background-color .2s ease; }
  /* 폭이 모자라면 가로 스크롤 대신 파일명을 줄임(…) */
  table.grid-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 13px; }
  .grid-table thead th {
    position: sticky; top: 0; z-index: 2; background: var(--fu-surface);
    height: 32px; padding: 0 12px; text-align: left;
    font-size: 11.5px; font-weight: 600; color: var(--fu-muted); white-space: nowrap;
    border-bottom: 1px solid var(--fu-line);
  }
  .grid-table th, .grid-table td { box-sizing: border-box; }
  .grid-table th.c-no, .grid-table td.c-no { width: 48px; text-align: center; padding: 0; }
  .grid-table td.c-no { color: var(--fu-faint); font-variant-numeric: tabular-nums; font-size: 12px; }
  .grid-table th.c-chk, .grid-table td.c-chk { width: 40px; text-align: center; padding: 0; }
  .grid-table th.c-status, .grid-table td.c-status { width: 112px; }
  .grid-table th.c-size, .grid-table td.c-size { width: 96px; text-align: right; padding-right: 18px; }
  .grid-table td.c-size { color: var(--fu-muted); font-variant-numeric: tabular-nums; font-size: 12.5px; white-space: nowrap; }
  .grid-table td {
    height: 40px; padding: 0 12px; border-bottom: 1px solid var(--fu-line);
    color: var(--fu-text); vertical-align: middle;
  }
  .grid-table tbody tr { transition: background-color .12s ease; }
  .grid-table tbody tr:last-child td { border-bottom: none; }
  .grid-table tbody tr:hover { background: var(--fu-bg-hover); }
  .grid-table tbody tr.selected { background: #f4f9ff; }
  .grid-table tbody tr.removed .grid-filename-text { color: var(--fu-faint); text-decoration: line-through; }
  .grid-table tbody tr.removed .grid-filename-icon,
  .grid-table tbody tr.removed .grid-filename-thumb { filter: grayscale(1); opacity: .45; }
  .grid-table input[type="checkbox"] {
    appearance: none; -webkit-appearance: none; margin: 0; vertical-align: middle;
    width: 16px; height: 16px; border-radius: 4px; cursor: pointer;
    border: 1.5px solid #d1d6db; background: #fff;
    display: inline-grid; place-content: center;
    transition: background-color .12s ease, border-color .12s ease;
  }
  .grid-table input[type="checkbox"]:hover { border-color: var(--fu-accent); }
  .grid-table input[type="checkbox"]:checked,
  .grid-table input[type="checkbox"]:indeterminate { background: var(--fu-accent); border-color: var(--fu-accent); }
  .grid-table input[type="checkbox"]:checked::after {
    content: ""; width: 8px; height: 4px; margin-top: -2px;
    border: 2px solid #fff; border-top: none; border-right: none; transform: rotate(-45deg);
  }
  .grid-table input[type="checkbox"]:indeterminate::after { content: ""; width: 8px; height: 2px; border-radius: 1px; background: #fff; }

  .grid-filename { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .grid-filename-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
  /* 실패 사유 */
  .row-error { margin-top: 2px; font-size: 11.5px; line-height: 1.35; color: var(--fu-error); overflow-wrap: anywhere; }
  .grid-root.dense .row-error { display: none; } /* 좁으면 상태 칩에 마우스를 올려 확인 */
  .grid-filename-icon {
    flex: none; width: 24px; height: 24px; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
    background: color-mix(in srgb, var(--tone) 12%, white); color: var(--tone);
  }
  .grid-filename-icon svg { width: 13px; height: 13px; }
  .grid-filename-thumb {
    flex: none; width: 24px; height: 24px; border-radius: 5px; object-fit: contain; display: block;
    background: var(--fu-fill);
    box-shadow: 0 0 0 1px rgba(0, 27, 55, .06); cursor: zoom-in; position: relative;
    transition: transform .2s ease, box-shadow .2s ease;
  }

  .grid-table .status-pill { height: 20px; padding: 0 7px; font-size: 11px; border-radius: 5px; }

  /* 문서종류 · 설명 열: categories / describe 속성이 있을 때만 */
  .grid-table .c-cat, .grid-table .c-desc { display: none; }
  .grid-root.show-cat .grid-table .c-cat { display: table-cell; width: 124px; padding: 0 8px; }
  .grid-root.show-desc .grid-table .c-desc { display: table-cell; padding: 0 8px; } /* 너비를 안 정해 파일명과 반씩 나눔 */
  .grid-cat, .tile-cat, .desc-input {
    font: inherit; font-size: 12.5px; color: var(--fu-text);
    height: 28px; border: 1px solid var(--fu-border); border-radius: 7px; background: var(--fu-surface);
    transition: border-color .15s ease, box-shadow .15s ease;
  }
  .grid-cat, .tile-cat {
    appearance: none; -webkit-appearance: none; cursor: pointer; width: 100%; padding: 0 24px 0 9px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238b95a1' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 8px center;
  }
  .desc-input { width: 100%; padding: 0 9px; }
  .desc-input::placeholder { color: var(--fu-faint); }
  .grid-cat:hover, .tile-cat:hover, .desc-input:hover { border-color: #d1d6db; }
  .grid-cat:focus, .tile-cat:focus, .desc-input:focus {
    outline: none; border-color: var(--fu-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--fu-accent) 18%, transparent);
  }
  .grid-cat.missing, .tile-cat.missing { border-color: color-mix(in srgb, var(--fu-error) 55%, white); color: var(--fu-error); }
  .meta-text { font-size: 12.5px; color: var(--fu-text-2); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta-text.empty { color: var(--fu-faint); }
  .grid-root.dense .grid-cat, .grid-root.dense .desc-input { height: 24px; font-size: 12px; }
  @container (max-width: 760px) {
    .grid-root.show-desc .grid-table .c-no { display: none; }
    .grid-table th.c-status, .grid-table td.c-status { width: 98px; padding: 0 4px; }
    .grid-table th.c-size, .grid-table td.c-size { width: 84px; padding: 0 14px 0 4px; }
    .grid-table .c-name { padding: 0 8px; }
  }
  @container (max-width: 600px) {
    .grid-root.show-desc .grid-table .c-desc { display: none; }
  }
  @container (max-width: 480px) {
    .grid-table .c-no, .grid-root.show-cat .grid-table .c-size { display: none; }
    .grid-root.show-cat .grid-table .c-cat { width: 104px; padding: 0 8px 0 2px; }
    .grid-table .c-name { padding: 0 6px 0 2px; }
    .grid-table tbody .c-name { padding-block: 5px; }
    .grid-filename-text { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; line-height: 1.35; }
  }

  /* 실패 → 다시 올리기 */
  .status-cell { display: inline-flex; align-items: center; gap: 4px; }
  .retry-btn {
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 6px; cursor: pointer; flex: none;
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--fu-error); background: var(--fu-error-soft);
    transition: background-color .15s ease, color .15s ease;
  }
  .retry-btn svg { width: 12px; height: 12px; }
  .retry-btn:hover { background: var(--fu-error); color: #fff; }
  .grid-root.dense .retry-btn, .grid-root.dense .cancel-btn { width: 18px; height: 18px; }
  .cancel-btn {
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 6px; cursor: pointer; flex: none;
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--fu-muted); background: var(--fu-fill);
    transition: background-color .15s ease, color .15s ease;
  }
  .cancel-btn svg { width: 11px; height: 11px; }
  .cancel-btn:hover { background: var(--fu-text-2); color: #fff; }

  /* PDF 미리보기: 아이콘을 누르면 열림 */
  .pdf-preview { cursor: zoom-in; transition: box-shadow .15s ease; }
  .pdf-preview:hover { box-shadow: 0 0 0 2px var(--fu-accent); }
  .pdf-preview:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--fu-accent); }

  /* height 안에 행이 다 안 들어가면 더 촘촘하게 (dense) */
  .grid-root.dense .grid-table thead th { height: 28px; font-size: 11px; }
  .grid-root.dense .grid-table td { height: 32px; font-size: 12.5px; }
  .grid-root.dense .grid-table td.c-size,
  .grid-root.dense .grid-table td.c-no { font-size: 11.5px; }
  .grid-root.dense .grid-filename-icon,
  .grid-root.dense .grid-filename-thumb { width: 20px; height: 20px; border-radius: 5px; }
  .grid-root.dense .grid-filename-icon svg { width: 11px; height: 11px; }
  .grid-root.dense .grid-table .status-pill { height: 18px; padding: 0 6px; font-size: 10.5px; }
  .grid-root.dense .grid-table input[type="checkbox"] { width: 15px; height: 15px; }
  .grid-root.dense .grid-undo-btn { width: 20px; height: 20px; }

  .grid-undo-btn {
    width: 22px; height: 22px; padding: 0; border: none; border-radius: 6px; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;
    color: var(--fu-accent); background: var(--fu-accent-soft);
    transition: background-color .15s ease, color .15s ease;
  }
  .grid-undo-btn svg { width: 13px; height: 13px; }
  .grid-undo-btn:hover { background: var(--fu-accent); color: #fff; }

  .grid-empty {
    padding: 40px 16px; text-align: center; color: var(--fu-muted); font-size: 13px;
    display: flex; flex-direction: column; align-items: center; gap: 10px;
  }
  .grid-empty-icon {
    width: 44px; height: 44px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--fu-fill); color: var(--fu-faint);
  }
  .grid-empty-icon svg { width: 22px; height: 22px; }
  /* 하단: 왼쪽은 제한 조건(옅게), 오른쪽은 현재 개수·용량 */
  .grid-footer {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 16px;
    padding: 8px 16px; border-top: 1px solid var(--fu-line);
    font-variant-numeric: tabular-nums;
  }
  .grid-limits {
    display: flex; align-items: center; gap: 5px; min-width: 0;
    font-size: 12px; color: var(--fu-faint);
  }
  .grid-limits svg { width: 13px; height: 13px; flex: none; }
  .grid-limits span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .grid-limits:empty { display: none; }
  .grid-summary { margin-left: auto; font-size: 12.5px; color: var(--fu-muted); white-space: nowrap; }
  .grid-summary b { color: var(--fu-text); font-weight: 700; }
  .grid-summary .sep { margin: 0 6px; color: var(--fu-faint); }
  .grid-summary.over-limit .size, .grid-summary.over-limit .size b { color: var(--fu-error); }
`;

// 화면 맨 위에 뜨는 것들(진행률 팝업·크게 보기·확대 이미지)의 스타일. 각자 섀도 DOM 안에 있어 화면 CSS 와 섞이지 않음
const LAYER_STYLE = `
    :host {
      all: initial !important;
      position: fixed !important; inset: 0 !important; display: block !important;
      width: auto !important; height: auto !important; max-width: none !important; max-height: none !important;
      margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important;
      overflow: visible !important; pointer-events: none !important; z-index: 2147483600 !important;
    }
    [data-fu-modal-backdrop], [data-fu-lightbox] { pointer-events: auto; }
    [data-fu-modal-backdrop] {
      position: fixed; inset: 0; z-index: 2147483600;
      background: rgba(0, 12, 30, .45);
      display: flex; align-items: center; justify-content: center;
      padding: 16px;
      font-family: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont,
        "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
      letter-spacing: -0.01em;
      animation: fu-modal-fade-in .18s ease;
    }
    @keyframes fu-modal-fade-in { from { opacity: 0 } to { opacity: 1 } }
    @keyframes fu-modal-pop { from { transform: translateY(8px) scale(.98); opacity: 0 } to { transform: none; opacity: 1 } }
    [data-fu-modal-card] {
      width: 100%; max-width: 340px;
      background: #ffffff; color: #191f28;
      border-radius: 20px; padding: 26px 24px 22px;
      box-shadow: 0 24px 64px rgba(0, 27, 55, .28);
      animation: fu-modal-pop .22s ease;
    }
    [data-fu-modal-title] { font-size: 17px; font-weight: 700; margin-bottom: 6px; }
    [data-fu-modal-sub] { font-size: 13px; color: #8b95a1; margin-bottom: 20px; }
    [data-fu-modal-row] { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; }
    [data-fu-modal-pct] { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; }
    [data-fu-modal-count] { font-size: 13px; color: #8b95a1; font-variant-numeric: tabular-nums; }
    [data-fu-modal-track] { height: 8px; border-radius: 999px; background: #f2f4f6; overflow: hidden; }
    [data-fu-modal-fill] { height: 100%; border-radius: 999px; background: #3182f6; transition: width .25s ease; }
    [data-fu-modal-cancel] {
      display: block; width: 100%; height: 44px; margin-top: 20px; border: none; border-radius: 12px; cursor: pointer;
      font: inherit; font-size: 14px; font-weight: 600; color: #4e5968; background: #f2f4f6;
      transition: background-color .15s ease;
    }
    [data-fu-modal-cancel]:hover:not(:disabled) { background: #e5e8eb; }
    [data-fu-modal-cancel]:disabled { color: #b0b8c1; cursor: default; }

    /* preview-mode="hover": 마우스를 올린 썸네일 위/아래에 뜨는 확대 이미지 */
    [data-fu-hover-preview] {
      position: fixed; z-index: 2147483400; pointer-events: none;
      width: 260px; height: 195px; object-fit: contain;
      background: #fff; border-radius: 12px;
      box-shadow: 0 16px 40px rgba(0, 27, 55, .22), 0 0 0 1px rgba(0, 27, 55, .06);
      animation: fu-hover-in .12s ease;
    }
    @keyframes fu-hover-in { from { opacity: 0; transform: scale(.96) } to { opacity: 1; transform: none } }

    /* preview-mode="modal" 이미지 크게 보기 */
    [data-fu-lightbox] {
      position: fixed; inset: 0; z-index: 2147483500;
      background: rgba(0, 12, 30, .82);
      display: flex; align-items: center; justify-content: center;
      padding: 56px 72px;
      font-family: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont,
        "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
      letter-spacing: -0.01em;
      animation: fu-modal-fade-in .18s ease;
    }
    [data-fu-lb-figure] {
      margin: 0; display: flex; flex-direction: column; align-items: center; gap: 14px;
      animation: fu-modal-pop .22s ease;
    }
    [data-fu-lb-img] {
      display: block; object-fit: contain; border-radius: 12px; background: #fff;
      max-width: min(1100px, calc(100vw - 144px)); max-height: calc(100vh - 170px);
      box-shadow: 0 24px 64px rgba(0, 0, 0, .4);
    }
    [data-fu-lb-img][hidden], [data-fu-lb-pdf][hidden], [data-fu-lb-error][hidden] { display: none; }
    [data-fu-lb-error] { margin: 0; padding: 28px 32px; border-radius: 12px; background: #fff; color: #191f28; font-size: 15px; }
    [data-fu-lb-pdf] {
      display: block; border: 0; border-radius: 12px; background: #fff;
      width: min(1000px, calc(100vw - 144px)); height: calc(100vh - 170px);
      box-shadow: 0 24px 64px rgba(0, 0, 0, .4);
    }
    @media (max-width: 600px) { [data-fu-lb-pdf] { width: calc(100vw - 24px); } }
    [data-fu-lb-caption] { display: flex; flex-direction: column; align-items: center; gap: 3px; color: #fff; text-align: center; }
    [data-fu-lb-name] { font-size: 14px; font-weight: 600; }
    [data-fu-lb-meta] { font-size: 12.5px; color: rgba(255, 255, 255, .6); font-variant-numeric: tabular-nums; }
    [data-fu-lightbox] button {
      position: absolute; width: 44px; height: 44px; padding: 0; border: none; border-radius: 50%; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      background: rgba(255, 255, 255, .12); color: #fff;
      transition: background-color .15s ease;
    }
    [data-fu-lightbox] button:hover { background: rgba(255, 255, 255, .26); }
    [data-fu-lightbox] button:focus { outline: none; }
    [data-fu-lightbox] button:focus-visible { box-shadow: 0 0 0 2px rgba(255, 255, 255, .55); }
    [data-fu-lightbox] button svg { width: 20px; height: 20px; }
    [data-fu-lb-close] { top: 16px; right: 16px; }
    [data-fu-lb-nav="-1"] { left: 16px; top: 50%; transform: translateY(-50%); }
    [data-fu-lb-nav="1"] { right: 16px; top: 50%; transform: translateY(-50%); }
    @media (max-width: 600px) {
      [data-fu-lightbox] { padding: 64px 12px 84px; }
      [data-fu-lb-img] { max-width: calc(100vw - 24px); }
      [data-fu-lb-nav="-1"], [data-fu-lb-nav="1"] { top: auto; bottom: 20px; transform: none; }
    }
  `;

// 인라인 SVG 아이콘 (currentColor 사용 — 테마·강조색을 그대로 따라감)
const ICONS = {
  uploadCloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.6 4.6 0 0 1-1.3-9 6 6 0 0 1 11.7-1.8A4.5 4.5 0 0 1 17 18"/><path d="M12 12v8"/><path d="m9 15 3-3 3 3"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h1.5a1.5 1.5 0 0 0 0-3H9v5"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M10 13h4"/></svg>',
  sheet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/></svg>',
  collapse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v4a1 1 0 0 1-1 1H4M20 9h-4a1 1 0 0 1-1-1V4M4 15h4a1 1 0 0 1 1 1v4M15 20v-4a1 1 0 0 1 1-1h4"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M3.5 13a9 9 0 1 0 2.6-7.4L3 9"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/></svg>',
  slides: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4M8 21h8"/></svg>',
  retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
};

// 확장자별 아이콘 + 색 (파일 종류가 한눈에 구분되도록)
const FILE_TYPES = [
  { exts: ['pdf'], icon: 'pdf', tone: '#f04452' },
  { exts: ['hwp', 'hwpx'], icon: 'doc', tone: '#1c8cf0' },
  { exts: ['doc', 'docx', 'txt', 'rtf'], icon: 'doc', tone: '#3366e6' },
  { exts: ['xls', 'xlsx', 'csv'], icon: 'sheet', tone: '#0f9d58' },
  { exts: ['ppt', 'pptx', 'key'], icon: 'slides', tone: '#f97316' },
  { exts: ['zip', 'rar', '7z', 'tar', 'gz'], icon: 'archive', tone: '#d99a00' },
  { exts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'heic'], icon: 'image', tone: '#8b5cf6' },
];
const DEFAULT_FILE_TYPE = { icon: 'file', tone: '#8b95a1' };

// HTML 본문과 속성("..." 안) 양쪽에서 안전하도록 따옴표까지 바꿈
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

// 문서종류 선택지 해석 → [{ code, name }]
//   "계약서,견적서"          이름이 곧 코드
//   "A:계약서,B:견적서"      첫 번째 : 앞이 코드, 뒤가 이름
//   '[{"code":"A","name":"계약서"}]'  JSON 배열. value/label 도 됨, 그 밖의 키는 category-keys="cd,cdNm"
function parseCategories(raw, keys) {
  let items = raw.split(',');
  if (raw.startsWith('[')) {
    try { items = JSON.parse(raw); } catch (_) {
      console.warn('[file-upload] categories 의 JSON 형식이 잘못되었습니다:', raw);
      return [];
    }
  }
  const [codeKey, nameKey] = keys.split(',').map((s) => s.trim());
  return items.filter((it) => it !== null && it !== undefined).map((it) => {
    if (typeof it === 'object') {
      const code = codeKey ? it[codeKey] : it.code ?? it.value;
      const name = nameKey ? it[nameKey] : it.name ?? it.label;
      return { code: String(code ?? ''), name: String(name ?? code ?? '') };
    }
    const s = String(it).trim();
    const at = s.indexOf(':');
    return at < 0 ? { code: s, name: s } : { code: s.slice(0, at).trim(), name: s.slice(at + 1).trim() };
  }).filter((c) => c.code);
}

// 스타일은 CSSOM 으로 넣음 → 인라인 스타일을 막는 보안 정책(CSP)에서도 디자인이 유지됨. 여러 개를 써도 한 벌만 공유
const sheetCache = new Map();
function applyStyle(root, css) {
  try {
    if (!sheetCache.has(css)) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      sheetCache.set(css, sheet);
    }
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheetCache.get(css)];
  } catch (_) {
    const style = document.createElement('style');
    style.textContent = css;
    root.appendChild(style);
  }
}
// 같은 이유로 템플릿에는 style="" 대신 data-css="" 를 쓰고, 그린 뒤에 옮겨 줌
function applyInlineCss(root) {
  root.querySelectorAll('[data-css]').forEach((el) => {
    el.style.cssText = el.dataset.css;
    el.removeAttribute('data-css');
  });
}

// 누르거나 열면 스크립트가 실행되는 주소(javascript: 등)를 버림. 서버가 준 주소라도 그대로 믿지 않음
function safeUrl(url) {
  if (!url) return null;
  try {
    return ['javascript:', 'vbscript:'].includes(new URL(url, document.baseURI).protocol) ? null : String(url);
  } catch (_) { return null; }
}

function abortError() {
  const err = new Error('Upload canceled');
  err.name = 'AbortError';
  return err;
}

function isPdf(name, type) {
  return type === 'application/pdf' || /\.pdf$/i.test(String(name || ''));
}

function fileTypeOf(name) {
  const ext = (String(name).split('.').pop() || '').toLowerCase();
  return FILE_TYPES.find((t) => t.exts.includes(ext)) || DEFAULT_FILE_TYPE;
}

let uidCounter = 0;
function nextId() {
  uidCounter += 1;
  return `fu-${Date.now().toString(36)}-${uidCounter}`;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes}B`;
  const units = ['KB', 'MB', 'GB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${Number(v.toFixed(1))}${units[i]}`;
}

// 받침 유무에 따라 조사 선택: josa('첨부파일', '을', '를') → '을'. 한글이 아니면 받침 없는 쪽
function josa(word, withBatchim, withoutBatchim) {
  const code = String(word).trim().slice(-1).charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return withoutBatchim;
  return code % 28 ? withBatchim : withoutBatchim;
}

// Content-Disposition 에서 파일명 꺼내기. 한글 파일명은 filename*=UTF-8''... 쪽을 우선
function filenameFromDisposition(header) {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (star) {
    try { return decodeURIComponent(star[1].trim().replace(/^"|"$/g, '')); } catch (_) { /* 아래로 */ }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/.exec(header);
  return plain ? plain[1].trim() : null;
}

// ===== 다국어 문구 =====
// {이름} = 값, {label|을/를} = 받침에 따라 고름(한국어), {n#file/files} = 1 이면 앞, 아니면 뒤(영어)
const MESSAGES = {
  ko: {
    label: '첨부파일', category: '문서종류', description: '설명', upload: '파일 업로드',
    dropText: '**클릭**하거나 파일을 끌어다 놓으세요', dropHere: '여기에 파일을 놓으세요',
    empty: '등록된 첨부파일이 없습니다. "파일첨부"를 눌러 추가하세요.', emptyReadonly: '첨부된 파일이 없습니다',
    attach: '파일첨부', attachShort: '첨부', addFile: '파일 추가', delete: '삭제', deleteFiles: '파일삭제', deleteAll: '전체파일삭제', deleteAllShort: '전체삭제',
    undo: '삭제 취소', retry: '다시 올리기', cancelUpload: '업로드 취소', canceling: '취소하는 중…', close: '닫기', prev: '이전', next: '다음',
    moveUp: '위로', moveDown: '아래로', expand: '크게 보기', collapse: '원래 크기로', resize: '끌어서 높이 조절 (더블클릭: 원래 높이)',
    download: '다운로드', downloadAll: '전체 다운로드', downloadSelected: '선택한 {n}개 다운로드', preview: '미리보기', previewFailed: '미리보기를 열 수 없습니다. PDF 파일이 아니거나 불러오지 못했습니다.',
    select: '선택', selectAll: '전체 선택', typeHere: '{label} 입력', status: '상태', fileName: '파일명', fileSize: '파일 크기',
    sNew: '신규', sExisting: '기존', sQueued: '대기', sUploading: '진행 {p}%', sDone: '완료', sFailed: '실패', sDeleted: '삭제',
    count: '파일 {n}개', etc: ' 등', required: '필수', requiredN: '필수 {n}개 이상', only: '{list}만', notList: '{list} 불가', perFile: '파일당 {size}',
    maxFiles: '최대 {n}개', maxSize: '최대 {size}', maxTotal: '전체 최대 {size}', allowed: '허용: {list}', blocked: '업로드 불가: {list}',
    saving: '저장 중입니다', pleaseWait: '창을 닫지 말고 잠시만 기다려 주세요.', progress: '{done} / {total}개', folder: '폴더', pastedName: '붙여넣은_이미지',
    folderError: '폴더 안의 파일을 읽지 못했습니다. 파일을 직접 선택해 주세요.', tooMany: '최대 {n}개까지만 업로드할 수 있습니다.',
    emptyFile: '빈 파일(0바이트)은 올릴 수 없습니다.', duplicate: '이미 추가된 파일입니다.', blockedType: '업로드할 수 없는 파일 형식입니다.', notAllowedType: '허용되지 않는 파일 형식입니다.',
    tooBig: '파일 용량이 {size}를 초과했습니다.', tooBigTotal: '전체 용량이 {size}를 초과했습니다.',
    undoTooMany: '최대 {n}개까지만 둘 수 있어 되돌릴 수 없습니다.', undoTooBig: '전체 용량 {size}를 넘어 되돌릴 수 없습니다.',
    vUploading: '파일을 업로드하고 있습니다. 끝난 뒤 다시 시도해 주세요.', vRequired: '{label|을/를} 1개 이상 등록해 주세요.',
    vMinFiles: '{label|은/는} {n}개 이상 등록해 주세요. (현재 {count}개)', vMaxFiles: '{label|은/는} 최대 {n}개까지 등록할 수 있습니다. (현재 {count}개)',
    vMaxTotal: '전체 용량이 {size}를 넘었습니다. (현재 {now})', vCategory: '{label|을/를} 선택하지 않은 파일이 {n}개 있습니다.',
    vUploadError: '업로드에 실패한 파일이 {n}개 있습니다. 삭제하거나 다시 시도해 주세요.', vNotUploaded: '아직 업로드되지 않은 파일이 {n}개 있습니다.',
    timeout: '서버 응답이 없어 중단했습니다. ({n}초)', network: '네트워크 오류로 실패했습니다.', loginExpired: '로그인이 만료되었습니다. 다시 로그인해 주세요.', noPermission: '권한이 없습니다.',
    badResponse: '서버 응답이 올바르지 않습니다. 로그인이 만료되었을 수 있습니다.',
    uploadFailed: '업로드 실패 (status {status})', presignFailed: '업로드 주소 받기 실패 (status {status})', downloadFailed: '다운로드 실패 (status {status})',
  },
  en: {
    label: 'Attachments', category: 'Type', description: 'Description', upload: 'Upload files',
    dropText: '**Click** or drag files here', dropHere: 'Drop files here',
    empty: 'No files yet. Select "Add files" to attach some.', emptyReadonly: 'No attachments',
    attach: 'Add files', attachShort: 'Add', addFile: 'Add file', delete: 'Delete', deleteFiles: 'Delete', deleteAll: 'Delete all', deleteAllShort: 'All',
    undo: 'Undo delete', retry: 'Try again', cancelUpload: 'Cancel upload', canceling: 'Canceling…', close: 'Close', prev: 'Previous', next: 'Next',
    moveUp: 'Move up', moveDown: 'Move down', expand: 'Expand', collapse: 'Restore size', resize: 'Drag to resize (double-click to reset)',
    download: 'Download', downloadAll: 'Download all', downloadSelected: 'Download {n} selected', preview: 'Preview', previewFailed: 'Cannot open the preview. The file is not a valid PDF or could not be loaded.',
    select: 'Select', selectAll: 'Select all', typeHere: 'Enter {label}', status: 'Status', fileName: 'File name', fileSize: 'Size',
    sNew: 'New', sExisting: 'Saved', sQueued: 'Waiting', sUploading: '{p}%', sDone: 'Done', sFailed: 'Failed', sDeleted: 'Deleted',
    count: '{n} {n#file/files}', etc: ', etc.', required: 'Required', requiredN: 'At least {n} required', only: '{list} only', notList: 'No {list}', perFile: '{size} per file',
    maxFiles: 'Up to {n} {n#file/files}', maxSize: 'Up to {size}', maxTotal: '{size} in total', allowed: 'Allowed: {list}', blocked: 'Not allowed: {list}',
    saving: 'Saving', pleaseWait: 'Please keep this window open.', progress: '{done} / {total}', folder: 'Folder', pastedName: 'pasted_image',
    folderError: 'Could not read the folder. Select the files instead.', tooMany: 'You can upload up to {n} {n#file/files}.',
    emptyFile: 'Empty files (0 bytes) cannot be uploaded.', duplicate: 'This file has already been added.', blockedType: 'This file type cannot be uploaded.', notAllowedType: 'This file type is not allowed.',
    tooBig: 'The file is larger than {size}.', tooBigTotal: 'The total size is over {size}.',
    undoTooMany: 'Cannot undo: the limit is {n} {n#file/files}.', undoTooBig: 'Cannot undo: the total size would be over {size}.',
    vUploading: 'Files are still uploading. Try again when they finish.', vRequired: '{label}: add at least 1 file.',
    vMinFiles: '{label}: add at least {n} files. (now {count})', vMaxFiles: '{label}: up to {n} {n#file/files} allowed. (now {count})',
    vMaxTotal: 'The total size is over {size}. (now {now})', vCategory: '{label}: not selected for {n} {n#file/files}.',
    vUploadError: '{n} {n#file/files} failed to upload. Delete or try again.', vNotUploaded: '{n} {n#file has/files have} not been uploaded yet.',
    timeout: 'Stopped: no response from the server. ({n}s)', network: 'Failed because of a network error.', loginExpired: 'Your session has expired. Please sign in again.', noPermission: 'You do not have permission.',
    badResponse: 'Unexpected response from the server. Your session may have expired.',
    uploadFailed: 'Upload failed (status {status})', presignFailed: 'Could not get an upload address (status {status})', downloadFailed: 'Download failed (status {status})',
  },
  ja: {
    label: '添付ファイル', category: '書類の種類', description: '説明', upload: 'ファイルをアップロード',
    dropText: '**クリック**またはファイルをドラッグしてください', dropHere: 'ここにファイルをドロップ',
    empty: '添付ファイルがありません。「ファイル添付」から追加してください。', emptyReadonly: '添付ファイルはありません',
    attach: 'ファイル添付', attachShort: '添付', addFile: 'ファイル追加', delete: '削除', deleteFiles: '削除', deleteAll: 'すべて削除', deleteAllShort: '全削除',
    undo: '削除を取り消す', retry: '再試行', cancelUpload: 'アップロードを中止', canceling: '中止しています…', close: '閉じる', prev: '前へ', next: '次へ',
    moveUp: '上へ', moveDown: '下へ', expand: '拡大表示', collapse: '元のサイズに戻す', resize: 'ドラッグで高さを調整（ダブルクリックで元に戻す）',
    download: 'ダウンロード', downloadAll: 'すべてダウンロード', downloadSelected: '選択した {n} 件をダウンロード', preview: 'プレビュー', previewFailed: 'プレビューを開けません。PDF ファイルではないか、読み込めませんでした。',
    select: '選択', selectAll: 'すべて選択', typeHere: '{label}を入力', status: '状態', fileName: 'ファイル名', fileSize: 'サイズ',
    sNew: '新規', sExisting: '既存', sQueued: '待機', sUploading: '{p}%', sDone: '完了', sFailed: '失敗', sDeleted: '削除',
    count: 'ファイル {n} 件', etc: ' など', required: '必須', requiredN: '{n} 件以上必須', only: '{list} のみ', notList: '{list} は不可', perFile: '各 {size} まで',
    maxFiles: '最大 {n} 件', maxSize: '最大 {size}', maxTotal: '合計 {size} まで', allowed: '使用可：{list}', blocked: '使用不可：{list}',
    saving: '保存中です', pleaseWait: 'ウィンドウを閉じずにお待ちください。', progress: '{done} / {total} 件', folder: 'フォルダー', pastedName: '貼り付け画像',
    folderError: 'フォルダー内のファイルを読み込めませんでした。ファイルを直接選択してください。', tooMany: 'アップロードできるのは最大 {n} 件です。',
    emptyFile: '空のファイル（0 バイト）はアップロードできません。', duplicate: 'すでに追加されているファイルです。', blockedType: 'アップロードできないファイル形式です。', notAllowedType: '許可されていないファイル形式です。',
    tooBig: 'ファイルサイズが {size} を超えています。', tooBigTotal: '合計サイズが {size} を超えています。',
    undoTooMany: '最大 {n} 件のため、元に戻せません。', undoTooBig: '合計サイズが {size} を超えるため、元に戻せません。',
    vUploading: 'アップロード中です。完了後にもう一度お試しください。', vRequired: '{label}を 1 件以上登録してください。',
    vMinFiles: '{label}を {n} 件以上登録してください。（現在 {count} 件）', vMaxFiles: '{label}は最大 {n} 件まで登録できます。（現在 {count} 件）',
    vMaxTotal: '合計サイズが {size} を超えています。（現在 {now}）', vCategory: '{label}が選択されていないファイルが {n} 件あります。',
    vUploadError: 'アップロードに失敗したファイルが {n} 件あります。削除するか、再試行してください。', vNotUploaded: 'まだアップロードされていないファイルが {n} 件あります。',
    timeout: 'サーバーから応答がないため中止しました。（{n} 秒）', network: 'ネットワークエラーで失敗しました。', loginExpired: 'ログインの有効期限が切れました。もう一度ログインしてください。', noPermission: '権限がありません。',
    badResponse: 'サーバーの応答が正しくありません。ログインの有効期限が切れた可能性があります。',
    uploadFailed: 'アップロード失敗 (status {status})', presignFailed: 'アップロード先の取得に失敗 (status {status})', downloadFailed: 'ダウンロード失敗 (status {status})',
  },
  zh: {
    label: '附件', category: '文件类型', description: '说明', upload: '上传文件',
    dropText: '**点击**或将文件拖到此处', dropHere: '将文件拖放到此处',
    empty: '暂无附件。请点击“添加文件”。', emptyReadonly: '没有附件',
    attach: '添加文件', attachShort: '添加', addFile: '添加文件', delete: '删除', deleteFiles: '删除', deleteAll: '全部删除', deleteAllShort: '全删',
    undo: '撤销删除', retry: '重试', cancelUpload: '取消上传', canceling: '正在取消…', close: '关闭', prev: '上一个', next: '下一个',
    moveUp: '上移', moveDown: '下移', expand: '放大', collapse: '恢复大小', resize: '拖动调整高度（双击恢复）',
    download: '下载', downloadAll: '全部下载', downloadSelected: '下载所选的 {n} 个文件', preview: '预览', previewFailed: '无法预览。该文件不是有效的 PDF，或加载失败。',
    select: '选择', selectAll: '全选', typeHere: '输入{label}', status: '状态', fileName: '文件名', fileSize: '大小',
    sNew: '新增', sExisting: '已有', sQueued: '等待', sUploading: '{p}%', sDone: '完成', sFailed: '失败', sDeleted: '删除',
    count: '{n} 个文件', etc: ' 等', required: '必填', requiredN: '至少 {n} 个', only: '仅限 {list}', notList: '不支持 {list}', perFile: '单个文件 {size}',
    maxFiles: '最多 {n} 个', maxSize: '最大 {size}', maxTotal: '总计最大 {size}', allowed: '允许: {list}', blocked: '不允许: {list}',
    saving: '正在保存', pleaseWait: '请勿关闭窗口，稍等片刻。', progress: '{done} / {total}', folder: '文件夹', pastedName: '粘贴的图片',
    folderError: '无法读取文件夹中的文件。请直接选择文件。', tooMany: '最多只能上传 {n} 个文件。',
    emptyFile: '无法上传空文件（0 字节）。', duplicate: '该文件已添加。', blockedType: '无法上传此类型的文件。', notAllowedType: '不允许此文件类型。',
    tooBig: '文件大小超过 {size}。', tooBigTotal: '总大小超过 {size}。',
    undoTooMany: '最多 {n} 个文件，无法撤销。', undoTooBig: '总大小将超过 {size}，无法撤销。',
    vUploading: '文件正在上传，请完成后重试。', vRequired: '{label}：请至少添加 1 个文件。',
    vMinFiles: '{label}：请至少添加 {n} 个文件。（当前 {count} 个）', vMaxFiles: '{label}：最多 {n} 个文件。（当前 {count} 个）',
    vMaxTotal: '总大小超过 {size}。（当前 {now}）', vCategory: '有 {n} 个文件未选择{label}。',
    vUploadError: '有 {n} 个文件上传失败。请删除或重试。', vNotUploaded: '还有 {n} 个文件未上传。',
    timeout: '服务器无响应，已停止。（{n} 秒）', network: '网络错误，操作失败。', loginExpired: '登录已过期，请重新登录。', noPermission: '没有权限。',
    badResponse: '服务器响应异常，登录可能已过期。',
    uploadFailed: '上传失败 (status {status})', presignFailed: '获取上传地址失败 (status {status})', downloadFailed: '下载失败 (status {status})',
  },
};

// 'en-US'·'en_US'(Java 의 Locale) → en-us, en 순으로 찾고, 없는 문구는 영어 → 한국어로 채움
function translate(locale, key, params = {}) {
  const code = String(locale).toLowerCase().replace(/_/g, '-');
  const text = [code, code.split('-')[0], 'en', 'ko'].map((c) => MESSAGES[c]?.[key]).find((m) => m !== undefined) ?? key;
  return text.replace(/\{(\w+)(?:([|#])([^/}]*)\/([^}]*))?\}/g, (_, name, kind, a, b) => {
    const v = params[name];
    if (kind === '#') return Number(v) === 1 ? a : b;
    return kind === '|' ? `${v}${josa(v, a, b)}` : `${v}`;
  });
}

// 화면에 떠 있는 컴포넌트들 (전체 언어를 바꿀 때 다시 그림)
const INSTANCES = new Set();

// 확장자를 속이는 이름을 바로잡음
//   "a.exe." "a.exe " : 윈도우는 끝의 점·공백을 떼고 저장하므로 실제로는 a.exe
//   글자 방향을 뒤집는 문자 : 실제로는 .scr 인데 화면에는 .pdf 로 끝나는 것처럼 보임
function cleanName(name) {
  return String(name ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[. ]+$/, '');
}

function matchAccept(file, acceptList) {
  if (!acceptList || acceptList.length === 0) return true;
  return matchAnyRule(file, acceptList);
}

// ".exe" 같은 확장자, "image/*" 같은 마임 그룹, "application/zip" 같은 정확한 마임 중 하나라도 맞으면 true
function matchAnyRule(file, rules) {
  const name = file.name.toLowerCase();
  const type = file.type || '';
  return rules.some((rule) => {
    const r = rule.trim().toLowerCase();
    if (!r) return false;
    if (r.startsWith('.')) return name.endsWith(r);
    if (r.endsWith('/*')) return type.startsWith(r.slice(0, -1));
    return type === r;
  });
}

// 서버가 4xx 로 알려 준 사유(JSON 의 message 또는 detail). 5xx 는 내부 오류 내용이 섞일 수 있어 보여 주지 않음
function serverMessage(status, body) {
  if (status < 400 || status >= 500) return '';
  let data;
  try { data = JSON.parse(body); } catch (_) { return ''; }
  const text = [data?.message, data?.detail].find((m) => typeof m === 'string' && m.trim());
  return text ? text.trim().slice(0, 200) : '';
}

// 20261222143000 (사용자 PC 시각)
function timeStamp(d = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  return [d.getFullYear(), ...[d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map(two)].join('');
}

// Next.js·Nuxt 처럼 서버에서 먼저 import 하는 환경에는 HTMLElement 가 없으므로 빈 클래스로 대신함 (화면에서만 동작)
const BaseElement = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

export class FileUploadElement extends BaseElement {
  static get observedAttributes() {
    return [
      'accept', 'exclude', 'max-size', 'max-files', 'disabled', 'multiple', 'preview', 'mode',
      'action', 'method', 'presign-endpoint', 'name', 'auto-upload',
      'variant', 'label', 'max-total-size', 'group-id', 'file-grp-id', 'progress-modal', 'progress-modal-text', 'height', 'preview-mode', 'required', 'min-files',
      'download-url', 'download-zip-url', 'readonly', 'editable',
      'categories', 'category-keys', 'describe', 'category-required', 'upload-timeout', 'response-timeout', 'form-name', 'form-delete-name',
      'category-label', 'describe-label', 'field-group-id', 'field-category', 'field-description',
      'max-concurrent', 'no-duplicate', 'field-sort-order', 'form-order-name', 'locale',
    ];
  }

  // <form> 안에 두면 일반 form 전송에 그룹아이디가 같이 실림 (form-name 속성)
  static get formAssociated() { return true; }

  constructor() {
    super();
    // 스크립트가 늦게 로드되면 그 전에 넣어 둔 값(el.headers = ... 등)이 가려지므로 따로 챙겼다가 화면에 붙을 때 적용
    this._preset = PRESET_PROPS.filter((k) => Object.prototype.hasOwnProperty.call(this, k)).map((k) => {
      const v = this[k];
      delete this[k];
      return [k, v];
    });
    this._internals = this.attachInternals ? this.attachInternals() : null;
    this._metaChanged = new Set(); // 기존 파일 중 문서종류·설명을 바꾼 것 (서버 반영은 호스트 몫)
    this._queued = new Set(); // upload() 줄에 서 있거나 올리는 중인 파일 id
    this._aborts = new Map(); // 올리는 중인 파일 id → AbortController (취소용)
    this._orderChanged = false; // ↑↓로 순서를 바꿨는지
    this._files = []; // FileItem[]
    this._rejected = []; // { id, name, reason }
    this._selected = new Set(); // 그리드형에서 체크된 파일 id
    this._removedExisting = []; // loadExisting()으로 불러온 뒤 삭제한 기존 파일들 (서버 반영은 호스트 몫)
    this._groupId = null; // 그룹아이디(atchFileId 등) — 서버가 처음 발급하면 자동으로 채워짐
    this._noGroup = false; // 서버가 그룹아이디를 안 쓰는지 (응답에 없으면 true)
    this._groupGate = null; // 첫 파일이 그룹아이디를 받아 오는 동안 나머지를 세워 두는 Promise
    this._expanded = false; // variant="grid" 전체화면 토글
    this.headers = {};
    this.uploader = null; // (fileItem, onProgress) => Promise<response>
    this.presignRequestBuilder = null; // (file) => body object
    this.responseIdMapper = null; // (response) => ({ serverId, groupId, downloadUrl? }) — 서버 응답 필드명이 다를 때 매핑
    this._downloader = null; // (fileItem) => Promise — 다운로드를 직접 처리할 때 (el.downloader 로 설정)

    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `

      <!-- variant="cards" (기본값) -->
      <div class="panel" part="panel" data-cards-root>
        <div class="drop-row" part="dropzone" tabindex="0" role="button" data-t-aria="upload">
          <div class="drop-icon">${ICONS.uploadCloud}</div>
          <div class="drop-text" data-text></div>
          <div class="drop-sub" data-sub></div>
        </div>
        <div class="rejected-list" data-rejected-list></div>
        <div class="file-list" data-file-list></div>
        <div class="cards-footer" data-cards-footer hidden>
          <div class="grid-limits" data-cards-limits></div>
          <div class="grid-summary" data-cards-summary></div>
        </div>
      </div>

      <!-- variant="grid" -->
      <div class="grid-root" part="grid" data-grid-root hidden>
        <div class="grid-header">
          <div class="grid-header-top">
            <div class="grid-title" data-grid-label></div>
            <div class="grid-toolbar">
              <button class="gbtn icon" type="button" data-act="move-up" data-edit data-t-title="moveUp">${ICONS.arrowUp}</button>
              <button class="gbtn icon" type="button" data-act="move-down" data-edit data-t-title="moveDown">${ICONS.arrowDown}</button>
              <span class="gbtn-sep" data-edit aria-hidden="true"></span>
              <button class="gbtn icon" type="button" data-act="download" data-t-title="download" hidden>${ICONS.download}</button>
              <button class="gbtn danger" type="button" data-act="delete-selected" data-edit data-t-title="deleteFiles">${ICONS.trash}<span class="lbl-long" data-t="deleteFiles"></span><span class="lbl-short" data-t="delete"></span></button>
              <button class="gbtn danger" type="button" data-act="delete-all" data-edit data-t-title="deleteAll"><span class="lbl-long" data-t="deleteAll"></span><span class="lbl-short" data-t="deleteAllShort"></span></button>
              <span class="gbtn-sep" data-edit aria-hidden="true"></span>
              <button class="gbtn icon" type="button" data-act="expand" data-t-title="expand">${ICONS.expand}</button>
              <button class="gbtn primary" type="button" data-act="add" data-edit data-t-title="attach">${ICONS.plus}<span class="lbl-long" data-t="attach"></span><span class="lbl-short" data-t="attachShort"></span></button>
            </div>
          </div>
        </div>
        <div class="rejected-list" data-grid-rejected-list></div>
        <div class="grid-table-wrap" data-grid-dropzone>
          <table class="grid-table">
            <thead>
              <tr>
                <th class="c-no">No</th>
                <th class="c-chk"><input type="checkbox" data-grid-select-all data-t-aria="selectAll" /></th>
                <th class="c-status" data-t="status"></th>
                <th class="c-name" data-t="fileName"></th>
                <th class="c-cat"></th>
                <th class="c-desc"></th>
                <th class="c-size" data-t="fileSize"></th>
              </tr>
            </thead>
            <tbody data-grid-body></tbody>
          </table>
        </div>
        <div class="grid-footer">
          <div class="grid-limits" data-grid-limits></div>
          <div class="grid-summary" data-grid-summary></div>
        </div>
        <div class="grid-drop-hint" aria-hidden="true">${ICONS.uploadCloud}<span data-t="dropHere"></span></div>
      </div>

      <div class="resize-handle" data-resize-handle data-t-title="resize" aria-hidden="true"></div>
      <input type="file" />
    `;

    applyStyle(root, DEFAULT_STYLE);

    // $dropzone: 클릭/드래그 안내문구 줄 (파일 생기면 .compact 로 줄어듦)
    // $panel: 전체를 감싸는 테두리 박스 (드래그 중 하이라이트, 드롭 수신 범위는 이쪽 전체)
    this.$panel = root.querySelector('.panel');
    this.$dropzone = root.querySelector('.drop-row');
    this.$text = root.querySelector('[data-text]');
    this.$sub = root.querySelector('[data-sub]');
    this.$input = root.querySelector('input[type="file"]');
    this.$rejectedList = root.querySelector('[data-rejected-list]');
    this.$fileList = root.querySelector('[data-file-list]');
    this.$cardsFooter = root.querySelector('[data-cards-footer]');
    this.$resizeHandle = root.querySelector('[data-resize-handle]');
    this.$cardsLimits = root.querySelector('[data-cards-limits]');
    this.$cardsSummary = root.querySelector('[data-cards-summary]');

    // variant="grid" 전용 참조
    this.$gridRoot = root.querySelector('[data-grid-root]');
    this.$gridLabel = root.querySelector('[data-grid-label]');
    this.$gridSummary = root.querySelector('[data-grid-summary]');
    this.$gridBody = root.querySelector('[data-grid-body]');
    this.$gridLimits = root.querySelector('[data-grid-limits]');
    this.$gridDropzone = root.querySelector('[data-grid-dropzone]');
    this.$gridRejectedList = root.querySelector('[data-grid-rejected-list]');
    this.$gridSelectAll = root.querySelector('[data-grid-select-all]');

    this._onDrop = this._onDrop.bind(this);
    this._onDragOver = this._onDragOver.bind(this);
    this._onDragLeave = this._onDragLeave.bind(this);
    this._onInputChange = this._onInputChange.bind(this);
    this._onClickZone = this._onClickZone.bind(this);
    this._onKeydownZone = this._onKeydownZone.bind(this);
    this._onGridToolbarClick = this._onGridToolbarClick.bind(this);
    this._onGridSelectAll = this._onGridSelectAll.bind(this);
    this._onThumbClick = this._onThumbClick.bind(this);
    this._onResizeStart = this._onResizeStart.bind(this);
    this._onResizeReset = this._onResizeReset.bind(this);
    this._onThumbOver = this._onThumbOver.bind(this);
    this._onThumbOut = this._onThumbOut.bind(this);
    this._hideHoverPreview = this._hideHoverPreview.bind(this);
    this._onPaste = this._onPaste.bind(this);
    this._onMetaChange = this._onMetaChange.bind(this);
    this._onRetryClick = this._onRetryClick.bind(this);
    this._onPreviewKey = this._onPreviewKey.bind(this);
    this._onCancelClick = this._onCancelClick.bind(this);
  }

  connectedCallback() {
    this._preset.splice(0).forEach(([k, v]) => { this[k] = v; });
    INSTANCES.add(this);
    // 화면에서 잠깐 빠졌다 돌아온 경우(위치 이동, keep-alive 등) 버렸던 미리보기 주소를 다시 만듦
    this._files.forEach((f) => { if (f.file && !f.previewUrl) f.previewUrl = this._previewOf(f.file); });
    // 클릭으로 파일 선택창 열기는 안내문구 줄에서만 (파일 목록·제거 버튼 클릭과 안 겹치게)
    this.$dropzone.addEventListener('click', this._onClickZone);
    this.$dropzone.addEventListener('keydown', this._onKeydownZone);
    // 드래그앤드롭은 박스 전체(파일 목록 위로 떨어뜨려도 되게)에서 받음
    this.$panel.addEventListener('dragover', this._onDragOver);
    this.$panel.addEventListener('dragleave', this._onDragLeave);
    this.$panel.addEventListener('drop', this._onDrop);
    this.$input.addEventListener('change', this._onInputChange);

    // variant="grid" 전용
    // 드롭은 표 안쪽만이 아니라 그리드 전체(헤더 포함)에서 받음
    this.$gridRoot.addEventListener('dragover', this._onDragOver);
    this.$gridRoot.addEventListener('dragleave', this._onDragLeave);
    this.$gridRoot.addEventListener('drop', this._onDrop);
    this.$gridRoot.querySelector('.grid-toolbar').addEventListener('click', this._onGridToolbarClick);
    this.$gridSelectAll.addEventListener('change', this._onGridSelectAll);
    this.shadowRoot.addEventListener('click', this._onThumbClick);
    this.$resizeHandle.addEventListener('pointerdown', this._onResizeStart);
    this.$resizeHandle.addEventListener('dblclick', this._onResizeReset);
    if (this._initialHeight === undefined) this._initialHeight = this.getAttribute('height');
    this.shadowRoot.addEventListener('mouseover', this._onThumbOver);
    this.shadowRoot.addEventListener('mouseout', this._onThumbOut);
    // 스크롤하면 띄운 확대 이미지 위치가 어긋나므로 그냥 닫음
    window.addEventListener('scroll', this._hideHoverPreview, true);
    document.addEventListener('paste', this._onPaste);
    this.shadowRoot.addEventListener('change', this._onMetaChange);
    this.shadowRoot.addEventListener('click', this._onRetryClick);
    this.shadowRoot.addEventListener('keydown', this._onPreviewKey);
    this.shadowRoot.addEventListener('click', this._onCancelClick);
    this._resizeObserver = new ResizeObserver(() => this._updateDensity());
    this._resizeObserver.observe(this.$fileList);
    this._resizeObserver.observe(this.$gridDropzone);

    this._syncInputAttrs();
    this._applyLocale();
    this._applyDisabled();
    this._applyVariant();
    this._applyReadonly();
    this._applyHeight();
    this._renderSub();
    this._renderFileList();
  }

  disconnectedCallback() {
    INSTANCES.delete(this);
    this.$dropzone.removeEventListener('click', this._onClickZone);
    this.$dropzone.removeEventListener('keydown', this._onKeydownZone);
    this.$panel.removeEventListener('dragover', this._onDragOver);
    this.$panel.removeEventListener('dragleave', this._onDragLeave);
    this.$panel.removeEventListener('drop', this._onDrop);
    this.$input.removeEventListener('change', this._onInputChange);
    this.$gridRoot.removeEventListener('dragover', this._onDragOver);
    this.$gridRoot.removeEventListener('dragleave', this._onDragLeave);
    this.$gridRoot.removeEventListener('drop', this._onDrop);
    this.$gridRoot.querySelector('.grid-toolbar').removeEventListener('click', this._onGridToolbarClick);
    this.$gridSelectAll.removeEventListener('change', this._onGridSelectAll);
    this.shadowRoot.removeEventListener('click', this._onThumbClick);
    this.$resizeHandle.removeEventListener('pointerdown', this._onResizeStart);
    this.$resizeHandle.removeEventListener('dblclick', this._onResizeReset);
    this.shadowRoot.removeEventListener('mouseover', this._onThumbOver);
    this.shadowRoot.removeEventListener('mouseout', this._onThumbOut);
    window.removeEventListener('scroll', this._hideHoverPreview, true);
    document.removeEventListener('paste', this._onPaste);
    this.shadowRoot.removeEventListener('change', this._onMetaChange);
    this.shadowRoot.removeEventListener('click', this._onRetryClick);
    this.shadowRoot.removeEventListener('keydown', this._onPreviewKey);
    this.shadowRoot.removeEventListener('click', this._onCancelClick);
    this._hideHoverPreview();
    this._resizeObserver?.disconnect();
    this._files.forEach((f) => {
      if (!f.file || !f.previewUrl) return;
      URL.revokeObjectURL(f.previewUrl);
      f.previewUrl = null;
    });
    this._hideProgressModal();
    this._closeLightbox();
  }

  attributeChangedCallback(name, _old, value) {
    // 화면(프레임워크)이 그룹아이디 속성을 바꾸면 따라감. 화면이 이미 아는 값이라 이벤트는 안 보냄
    if ((name === 'group-id' || name === 'file-grp-id') && String(value ?? '') !== String(this._groupId ?? '')) {
      this._groupId = value || null;
      this._noGroup = false;
    }
    this._syncInputAttrs();
    if (name === 'variant') this._applyVariant();
    if (name === 'readonly' || name === 'editable') this._applyReadonly();
    if (name === 'disabled') this._applyDisabled();
    if (name === 'locale') this._refreshLocale();
    if (name === 'height') this._applyHeight();
    this._renderSub();
    this._renderFileList();
  }

  // <fieldset disabled> 안에 있거나 disabled 속성이 바뀌면 브라우저가 불러 줌
  formDisabledCallback(off) {
    this._formOff = off;
    this._applyDisabled();
  }
  get _off() { return this.hasAttribute('disabled') || !!this._formOff; }
  // inert: 마우스뿐 아니라 키보드(Tab·Enter)로도 못 누르게 함
  _applyDisabled() {
    [this.$panel, this.$gridRoot, this.$resizeHandle].forEach((el) => { el.inert = this._off; });
  }

  // ---- 다국어 ----
  // locale 속성 → FileUploadElement.locale(전체 기본값) 순. "auto" 면 화면의 lang 속성을 따라감
  get locale() { return this.getAttribute('locale') || FileUploadElement.locale; }
  get _lang() {
    if (this.locale !== 'auto') return this.locale;
    return this.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || 'ko';
  }
  _t(key, params) { return translate(this._lang, key, params); }
  // 용량. 일본어는 숫자와 단위 사이를 띄운다: 20 MB
  _size(bytes) {
    const text = formatBytes(bytes);
    return /^ja\b/i.test(this._lang) ? text.replace(/(?=[KMG]?B$)/, ' ') : text;
  }
  // HTML 안에 넣을 때 (addLocale 로 넣은 문구에 기호가 있어도 안전하게)
  _h(key, params) { return this._escape(this._t(key, params)); }
  // 고정 문구: data-t(글자) / data-t-title(툴팁+읽어주기) / data-t-aria(읽어주기만)
  _applyLocale() {
    this.shadowRoot.querySelectorAll('[data-t]').forEach((el) => { el.textContent = this._t(el.dataset.t); });
    this.shadowRoot.querySelectorAll('[data-t-title]').forEach((el) => { el.title = this._t(el.dataset.tTitle); el.setAttribute('aria-label', el.title); });
    this.shadowRoot.querySelectorAll('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', this._t(el.dataset.tAria)));
  }
  _refreshLocale() {
    this._applyLocale();
    this._applyReadonly();
    this._renderSub();
    this._renderRejected();
    this._renderFileList();
  }

  // 드래그 상태 표시를 카드형(.panel)·그리드형(.grid-root) 둘 다에 반영
  _setDragging(on) {
    this.$panel.classList.toggle('dragging', on);
    this.$gridRoot.classList.toggle('dragging', on);
  }

  _applyVariant() {
    const isGrid = this.variant === 'grid';
    this.$panel.hidden = isGrid;
    this.$rejectedList.hidden = isGrid;
    this.$gridRoot.hidden = !isGrid;
    this.$gridRejectedList.hidden = !isGrid;
  }

  // 수정불가: 편집용 요소([data-edit])는 CSS로 숨기고, 카드형 안내 문구는 "없음" 문구로
  _applyReadonly() {
    const ro = this.readonly;
    this.$panel.classList.toggle('ro', ro);
    this.$gridRoot.classList.toggle('ro', ro);
    // 문구의 **...** 는 강조색으로
    this.$text.innerHTML = this._escape(this._t(ro ? 'emptyReadonly' : 'dropText')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (ro) {
      this.$dropzone.removeAttribute('tabindex');
      this.$dropzone.removeAttribute('role');
      this._selected.clear();
      this._setDragging(false);
    } else {
      this.$dropzone.setAttribute('tabindex', '0');
      this.$dropzone.setAttribute('role', 'button');
    }
  }

  // height 속성 = 컴포넌트 전체 높이. 절대 늘어나지 않고 목록만 안에서 스크롤 (그리드 전체화면 중엔 해제)
  _applyHeight() {
    this.$gridRoot.style.height = (this.height && !this._expanded) ? this.height : '';
    this.$panel.style.height = this.height || '';
    this._updateDensity();
  }

  // ---- 속성 getter ----
  get accept() { return this.getAttribute('accept') || ''; }
  get acceptList() { return this.accept ? this.accept.split(',').map((s) => s.trim()).filter(Boolean) : []; }
  get excludeList() { return (this.getAttribute('exclude') || '').split(',').map((s) => s.trim()).filter(Boolean); }
  get maxSize() { const v = Number(this.getAttribute('max-size')); return Number.isFinite(v) && v > 0 ? v : null; }
  get maxFiles() { const v = Number(this.getAttribute('max-files')); return Number.isFinite(v) && v > 0 ? v : null; }
  get multiple() { return this.hasAttribute('multiple'); }
  get preview() { return this.hasAttribute('preview'); }
  get autoUpload() { return this.hasAttribute('auto-upload'); }
  get fieldName() { return this.getAttribute('name') || 'file'; }
  get mode() {
    const m = this.getAttribute('mode');
    if (m) return m;
    if (this.getAttribute('presign-endpoint')) return 'presigned';
    if (this.getAttribute('action')) return 'multipart';
    return 'manual';
  }

  get variant() { return this.getAttribute('variant') === 'grid' ? 'grid' : 'cards'; }
  get label() { return this.getAttribute('label') || this._t('label'); }
  get maxTotalSize() { const v = Number(this.getAttribute('max-total-size')); return Number.isFinite(v) && v > 0 ? v : null; }
  get progressModal() { return this.hasAttribute('progress-modal'); }
  get progressModalText() { return this.getAttribute('progress-modal-text') || this._t('saving'); }
  get height() { return this.getAttribute('height') || null; }
  get resizable() { return this.hasAttribute('resizable'); }
  _px(attr) { const v = parseFloat(this.getAttribute(attr)); return Number.isFinite(v) && v > 0 ? v : null; }
  get previewMode() { return this.getAttribute('preview-mode') === 'modal' ? 'modal' : 'hover'; }
  /** 수정불가 여부: readonly 속성 또는 editable="false" */
  get readonly() { return this.hasAttribute('readonly') || this.getAttribute('editable') === 'false'; }
  get editable() { return !this.readonly; }
  /** 문서종류 선택지 [{ code, name }]. code 가 저장되고 name 이 보임 */
  get categoryList() {
    const raw = (this.getAttribute('categories') || '').trim();
    const keys = this.getAttribute('category-keys') || '';
    if (this._catCache?.raw !== raw || this._catCache.keys !== keys) this._catCache = { raw, keys, list: parseCategories(raw, keys) };
    return this._catCache.list;
  }
  // 배열은 JSON 으로 바꿔 속성에 둠 → 어디서 넣든 속성 하나만 보면 됨
  get categories() { return this.categoryList; }
  set categories(v) {
    if (v === null || v === undefined || v === '') this.removeAttribute('categories');
    else this.setAttribute('categories', typeof v === 'string' ? v : JSON.stringify(v));
  }
  /** 코드 → 보이는 이름. 목록에 없는 코드(폐기된 코드 등)는 코드 그대로 */
  categoryName(code) { return this.categoryList.find((c) => c.code === String(code))?.name ?? String(code ?? ''); }
  /** 화면에 보이는 열 제목 */
  get categoryLabel() { return this.getAttribute('category-label') || this._t('category'); }
  get describeLabel() { return this.getAttribute('describe-label') || this._t('description'); }
  /**
   * 서버와 주고받는 필드 이름. 서버 규격에 맞춰 바꿈
   *   field-group-id="fileGrpId" field-category="docKind" field-description="docMemo"
   * 업로드 요청 필드, 업로드 응답·loadExisting 항목에서 읽는 이름, getChangedMeta() 결과에 모두 적용
   */
  get fieldNames() {
    return {
      groupId: this.getAttribute('field-group-id') || 'groupId',
      category: this.getAttribute('field-category') || 'category',
      description: this.getAttribute('field-description') || 'description',
      sortOrder: this.getAttribute('field-sort-order') || 'sortOrder',
    };
  }
  /** 동시에 올리는 파일 수 (기본 3) */
  get maxConcurrent() { const v = Number(this.getAttribute('max-concurrent')); return Number.isFinite(v) && v >= 1 ? Math.floor(v) : 3; }
  /** 같은 파일(이름+용량) 두 번 넣기 막기 */
  get noDuplicate() { return this.hasAttribute('no-duplicate'); }
  /** 파일별 설명 입력칸 (그리드형) */
  get describe() { return this.hasAttribute('describe'); }
  /** 다 보낸 뒤 서버 응답을 기다리는 최대 시간(초). 없으면 무제한 */
  get responseTimeout() { return this._px('response-timeout'); }
  /** 보내는 중에 N초 동안 진행이 없으면 업로드 실패 처리. 없으면 무제한 */
  get uploadTimeout() { const v = Number(this.getAttribute('upload-timeout')); return Number.isFinite(v) && v > 0 ? v : null; }

  // 그룹아이디(atchFileId 등). 처음엔 group-id 속성 값을 쓰다가, 서버가 새로 발급하면
  // 프로퍼티로 갱신되고 group-id-change 이벤트가 발생한다.
  // 속성 이름은 group-id 와 file-grp-id 둘 다 됨. 발급된 값은 속성에도 써 줌.
  get groupId() { return this._groupId; }
  set groupId(next) {
    const v = next === undefined || next === '' ? null : next;
    const changed = v !== this._groupId;
    this._groupId = v;
    this._noGroup = false;
    if (this.hasAttribute('file-grp-id')) this.setAttribute('file-grp-id', v ?? '');
    else if (v === null) this.removeAttribute('group-id');
    else this.setAttribute('group-id', v);
    if (changed) this._emit('group-id-change', { groupId: v });
    this._syncForm();
  }

  // 설정하면 다운로드 UI가 켜지므로 다시 그림
  get downloader() { return this._downloader; }
  set downloader(fn) {
    this._downloader = typeof fn === 'function' ? fn : null;
    if (this.isConnected) this._renderFileList();
  }

  _syncInputAttrs() {
    if (this.multiple) this.$input.setAttribute('multiple', '');
    else this.$input.removeAttribute('multiple');
    if (this.accept) this.$input.setAttribute('accept', this.accept);
    else this.$input.removeAttribute('accept');
  }

  _renderSub() {
    const parts = [];
    if (this.acceptList.length) parts.push(this._t('allowed', { list: this.acceptList.join(', ') }));
    if (this.excludeList.length) parts.push(this._t('blocked', { list: this.excludeList.join(', ') }));
    if (this.maxSize) parts.push(this._t('maxSize', { size: this._size(this.maxSize) }));
    if (this.maxFiles) parts.push(this._t('maxFiles', { n: this.maxFiles }));
    this.$sub.textContent = parts.join(' · ');
  }

  // ---- 이벤트 핸들러 ----
  _onClickZone() {
    if (this._off || this.readonly) return;
    this.$input.click();
  }

  _onKeydownZone(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this._onClickZone();
    }
  }

  _onDragOver(e) {
    e.preventDefault(); // 수정불가여도 막아 둬야 브라우저가 떨어뜨린 파일을 열어버리지 않음
    if (this._off || this.readonly) return;
    this._setDragging(true);
  }

  _onDragLeave(e) {
    // 안쪽 자식 요소 사이를 오갈 때도 dragleave가 와서 깜빡이므로, 영역 밖으로 나갔을 때만 해제
    if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return;
    this._setDragging(false);
  }

  _onDrop(e) {
    e.preventDefault();
    this._setDragging(false);
    if (this._off || this.readonly) return;
    this._filesFromDrop(e.dataTransfer).then((files) => this.addFiles(files));
  }

  // 폴더를 끌어다 놓으면 안의 파일을 전부 꺼내서 넣음 (하위 폴더 포함, 숨김 파일 제외).
  // dataTransfer 항목은 이벤트가 끝나면 사라지므로 entry 는 await 전에 먼저 받아 둠
  async _filesFromDrop(dt) {
    const entries = Array.from(dt.items || [])
      .filter((i) => i.kind === 'file')
      .map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null));
    if (!entries.some((en) => en && en.isDirectory)) return Array.from(dt.files || []);

    const out = [];
    const walk = async (entry) => {
      if (!entry || entry.name.startsWith('.')) return;
      if (entry.isFile) {
        out.push(await new Promise((res, rej) => entry.file(res, rej)));
        return;
      }
      const reader = entry.createReader();
      // readEntries 는 한 번에 일부만 주므로 빈 배열이 올 때까지 반복
      for (;;) {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const child of batch) await walk(child);
      }
    };
    try {
      for (const en of entries) await walk(en);
    } catch (_) {
      this._reject(this._t('folder'), 'folderError');
      this._renderRejected();
    }
    return out;
  }

  // Ctrl+V: 캡처한 이미지나 복사한 파일을 붙여넣기.
  // 화면에 여러 개가 있어도 마우스가 올라가 있거나 포커스가 있는 컴포넌트 하나만 받음
  _onPaste(e) {
    if (this._off || this.readonly) return;
    const files = Array.from(e.clipboardData?.files || []);
    if (!files.length) return;
    const focused = this.matches(':focus-within');
    if (!focused && !this.matches(':hover')) return;
    // 다른 입력칸에 글자를 붙여넣는 중이면 건드리지 않음
    const t = e.composedPath()[0];
    if (!focused && t && (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName))) return;
    e.preventDefault();
    const stamp = timeStamp();
    this.addFiles(files.map((f, i) => {
      // 캡처 이미지는 이름이 전부 image.png 라서 겹치지 않게 바꿈
      if (!/^image\.(png|jpe?g|gif|webp)$/i.test(f.name)) return f;
      const ext = f.name.split('.').pop();
      return new File([f], `${this._t('pastedName')}_${stamp}${files.length > 1 ? `_${i + 1}` : ''}.${ext}`, { type: f.type, lastModified: Date.now() });
    }));
  }

  _onInputChange(e) {
    this.addFiles(e.target.files);
    this.$input.value = '';
  }

  // ---- 공개 API ----
  addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    // "삭제" 표시된 기존 파일은 저장 때 지워지므로 개수·용량 제한 계산에서 뺌
    let remainingSlots = this.maxFiles ? Math.max(0, this.maxFiles - this.totalRowSize) : Infinity;
    let runningTotal = this.totalSize;

    // 1개 모드는 새 파일이 기존 것을 대신함. 아래 검사를 통과한 파일이 있을 때만 바꿈
    const single = !this.multiple;
    if (single) {
      remainingSlots = 1;
      runningTotal = 0;
    }

    for (const raw of incoming) {
      const safeName = cleanName(raw.name) || 'file';
      const file = safeName === raw.name ? raw : new File([raw], safeName, { type: raw.type, lastModified: raw.lastModified });
      if (remainingSlots <= 0) {
        this._reject(file.name, 'tooMany', { n: single ? 1 : this.maxFiles });
        continue;
      }
      if (file.size === 0) {
        this._reject(file.name, 'emptyFile');
        continue;
      }
      // no-duplicate: 이름과 용량이 같은 파일이 이미 목록에 있으면(삭제 표시 제외) 막음
      if (this.noDuplicate && !single && this._files.some((f) => f.status !== 'removed'
        && this._itemName(f) === file.name && this._itemSize(f) === file.size)) {
        this._reject(file.name, 'duplicate');
        continue;
      }
      if (this.excludeList.length && matchAnyRule(file, this.excludeList)) {
        this._reject(file.name, 'blockedType');
        continue;
      }
      if (!matchAccept(file, this.acceptList)) {
        this._reject(file.name, 'notAllowedType');
        continue;
      }
      if (this.maxSize && file.size > this.maxSize) {
        this._reject(file.name, 'tooBig', { size: this._size(this.maxSize) });
        continue;
      }
      if (this.maxTotalSize && runningTotal + file.size > this.maxTotalSize) {
        this._reject(file.name, 'tooBigTotal', { size: this._size(this.maxTotalSize) });
        continue;
      }

      // 서버에 있던 파일은 "삭제" 표시로 남겨 저장할 때 같이 지워지게 하고, 안 올린 파일은 바로 뺌
      if (single) this._activeFiles().forEach((f) => this._takeOut(f));

      const item = {
        id: nextId(),
        serverId: null, // 서버에 저장되기 전까지 null. 업로드 성공하면 채워짐
        groupId: this.groupId,
        file,
        name: file.name,
        size: file.size,
        status: 'pending', // 아직 저장 안 됨 — 그리드형에서는 "추가" 배지
        progress: 0,
        previewUrl: this._previewOf(file),
        previewKind: isPdf(file.name, file.type) ? 'pdf' : 'image',
        downloadUrl: null,
        category: '',
        description: '',
        error: null,
        response: null,
      };
      this._files.push(item);
      remainingSlots -= 1;
      runningTotal += file.size;
    }

    this._renderFileList();
    this._renderRejected();
    this._emit('files-change', { files: this.getFiles() });

    if (this.autoUpload) this.upload();
  }

  /**
   * 서버에 이미 저장되어 있는 첨부파일들을 그리드에 불러온다 (예: 기존 글 수정 화면 진입 시).
   * items: [{ id, groupId?, name, size, url?, downloadUrl? }, ...]  — id는 서버 측 파일 식별자(fileSn 등)
   *   url          이미지 미리보기 주소 (preview 속성이 있을 때)
   *   downloadUrl  이 파일만 다른 다운로드 주소를 쓸 때 (없으면 download-url 템플릿으로 만듦)
   */
  loadExisting(items) {
    const fn = this.fieldNames;
    (Array.isArray(items) ? items : []).forEach((it) => {
      // 같은 파일을 두 번 불러오면 무시 (React StrictMode 처럼 화면 진입 코드가 두 번 도는 경우)
      if (it.id != null && this._files.some((f) => f.serverId != null && String(f.serverId) === String(it.id))) return;
      this._files.push({
        id: nextId(),
        serverId: it.id ?? null,
        groupId: it[fn.groupId] ?? it.groupId ?? this.groupId ?? null,
        file: null,
        name: it.name,
        size: it.size,
        status: 'existing',
        progress: 100,
        previewUrl: this.preview ? safeUrl(it.url) : null,
        previewKind: isPdf(it.name) ? 'pdf' : 'image',
        downloadUrl: safeUrl(it.downloadUrl),
        category: String(it[fn.category] ?? it.category ?? ''),
        description: it[fn.description] ?? it.description ?? '',
        error: null,
        response: null,
      });
    });
    this._renderFileList();
    this._emit('files-change', { files: this.getFiles() });
  }

  _previewOf(file) {
    return this.preview && (file.type.startsWith('image/') || isPdf(file.name, file.type)) ? URL.createObjectURL(file) : null;
  }

  removeFile(id) {
    const item = this._files.find((f) => f.id === id);
    if (!item || item.status === 'removed') return;
    this._takeOut(item);
    this._renderFileList();
    this._emit('files-change', { files: this.getFiles() });
  }

  // 파일 하나를 목록에서 빼거나 "삭제" 표시함 (화면 갱신은 부르는 쪽에서)
  _takeOut(item) {
    const { id } = item;
    // 올리는 중이거나 줄 서 있던 파일이면 먼저 멈춤
    if (this._aborts.has(id) || this._queued.has(id)) this.cancelUpload(id);
    this._selected.delete(id);

    // 서버에 이미 저장된 적 있는 파일(기존 로드분이든, 방금 업로드 성공한 것이든)은 바로 지우지 않고
    // "삭제" 상태로 표시만 해둔다 — 실제 삭제는 호스트가 저장 시점에 책임지고, 그 전엔 되돌릴 수 있게.
    if (item.serverId != null && item.serverId !== '') {
      item.prevStatus = item.status; // 되돌릴 때 쓸 원래 상태
      item.status = 'removed';
      this._removedExisting.push(item);
      this._emit('remove-existing', {
        id: item.id, serverId: item.serverId, groupId: item.groupId, name: this._itemName(item),
      });
    } else {
      // 저장된 적 없는 새 파일은 바로 목록에서 치운다
      this._files = this._files.filter((f) => f !== item);
      if (item.file && item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  }

  /** "삭제" 표시된 기존 파일을 저장 전 상태로 되돌린다 (removeFile로 마킹한 것을 취소). */
  restoreFile(id) {
    const item = this._files.find((f) => f.id === id);
    if (!item || item.status !== 'removed') return;

    // 삭제 표시 후 새 파일을 넣어서 자리가 찼으면 되돌릴 수 없음
    const full = this.multiple
      ? this.maxFiles && this.totalRowSize >= this.maxFiles
      : this._activeFiles().some((f) => f.status !== 'existing'); // 1개 모드: 대신 넣은 새 파일이 있으면
    if (full) {
      this._reject(this._itemName(item), 'undoTooMany', { n: this.multiple ? this.maxFiles : 1 });
      this._renderRejected();
      return;
    }
    if (this.maxTotalSize && this.totalSize + this._itemSize(item) > this.maxTotalSize) {
      this._reject(this._itemName(item), 'undoTooBig', { size: this._size(this.maxTotalSize) });
      this._renderRejected();
      return;
    }

    item.status = item.prevStatus || 'existing';
    this._removedExisting = this._removedExisting.filter((f) => f.id !== id);
    this._renderFileList();
    this._emit('restore-existing', {
      id: item.id, serverId: item.serverId, groupId: item.groupId, name: this._itemName(item),
    });
    this._emit('files-change', { files: this.getFiles() });
  }

  deleteSelected() {
    [...this._selected].forEach((id) => this.removeFile(id));
  }

  /** 전체파일삭제: 파일삭제와 같은 규칙 — 기존 파일은 "삭제" 표시(되돌리기 가능, getRemovedExisting에 포함), 새 파일은 바로 제거 */
  deleteAll() {
    [...this._files].forEach((f) => this.removeFile(f.id));
  }

  /**
   * 글 저장이 끝난 뒤 호출: 지금 화면을 "저장된 상태"로 만듦.
   * 올린 파일은 "기존"으로 바꾸고, 삭제 표시한 파일은 목록에서 빼고, 문서종류·설명·순서 변경 표시를 지움.
   * 아직 안 올렸거나 실패한 파일은 그대로 둠
   */
  markSaved() {
    this._dropRemoved();
    this._files.forEach((f) => { if (f.status === 'success') f.status = 'existing'; });
    this._metaChanged.clear();
    this._orderChanged = false;
    this._renderFileList();
    this._emit('files-change', { files: this.getFiles() });
  }

  // "삭제" 표시한 파일을 목록에서 완전히 뺌
  _dropRemoved() {
    this._files = this._files.filter((f) => {
      if (f.status !== 'removed') return true;
      if (f.file && f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      return false;
    });
    this._removedExisting = [];
  }

  /**
   * 완전 초기화 (예: 저장이 끝난 뒤 다음 글을 쓰려고 화면을 비울 때). 삭제 대상 목록과 그룹아이디도 비움
   * options.keepGroupId  true면 그룹아이디는 남김 (같은 글의 파일을 다시 불러올 때)
   */
  clear({ keepGroupId = false } = {}) {
    this.cancelAll(); // 올리던 게 있으면 먼저 멈춤
    this._files.forEach((f) => f.file && f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    this._files = [];
    this._removedExisting = [];
    this._rejected = [];
    this._selected.clear();
    this._metaChanged.clear();
    this._orderChanged = false;
    if (!keepGroupId) this.groupId = null;
    this._renderFileList();
    this._renderRejected();
    this._emit('files-change', { files: [] });
  }

  getFiles() {
    return this._files.map((f) => ({ ...f }));
  }

  getRemovedExisting() {
    return this._removedExisting.map((f) => ({ ...f }));
  }

  /** 서버에서 삭제를 끝낸 뒤 호출. 지운 파일은 되돌릴 수 없으므로 화면에서도 뺌 */
  clearRemovedExisting() {
    if (!this._removedExisting.length) return;
    this._dropRemoved();
    this._renderFileList();
    this._emit('files-change', { files: this.getFiles() });
  }

  /** 업로드에 실패한 파일 하나만 다시 올림 (행·타일의 ↻ 버튼과 같음) */
  retryFile(id) {
    const item = this._files.find((f) => f.id === id);
    if (!item || item.status !== 'error') return Promise.resolve();
    return this.upload({ only: [id], modal: false });
  }

  _onRetryClick(e) {
    const btn = e.target.closest('[data-retry]');
    if (btn && !this.readonly) this.retryFile(btn.dataset.retry);
  }

  // PDF 미리보기 아이콘: 키보드(Enter/Space)로도 열림
  _onPreviewKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest?.('.pdf-preview');
    if (!el) return;
    e.preventDefault();
    this._openLightbox(el.dataset.previewId);
  }

  // ===== 문서종류 · 설명 =====
  // 새 파일은 업로드할 때 category / description 으로 같이 보냄.
  // 기존 파일을 바꾸면 getChangedMeta() 에 모아 두니 저장할 때 서버에 반영

  /** meta: { category?, description? } */
  setFileMeta(id, meta = {}, fromInput = false) {
    const item = this._files.find((f) => f.id === id);
    if (!item) return;
    let changed = false;
    ['category', 'description'].forEach((k) => {
      if (meta[k] === undefined || meta[k] === item[k]) return;
      item[k] = String(meta[k] ?? '');
      changed = true;
    });
    if (!changed) return;
    if (item.serverId != null) this._metaChanged.add(item.id);
    // 문서종류 필수면 빨간 표시를 바로 갱신 (설명 입력칸은 다시 그리지 않아야 포커스가 안 튐)
    // 코드에서 바꾼 거면 화면의 선택칸·입력칸도 새 값으로 다시 그림
    if (!fromInput || (meta.category !== undefined && this.hasAttribute('category-required'))) this._renderFileList();
    this._emit('file-meta-change', {
      id: item.id, serverId: item.serverId, groupId: item.groupId, name: this._itemName(item),
      category: item.category, categoryName: this.categoryName(item.category), description: item.description,
    });
    this._syncForm();
  }

  /**
   * 서버에 있는 파일 중 문서종류·설명을 바꾼 것 → 저장할 때 서버에 반영.
   * field-* 속성으로 정한 이름으로도 같은 값이 들어 있어 그대로 서버에 보내면 됨
   */
  getChangedMeta() {
    const fn = this.fieldNames;
    return this._files
      .filter((f) => this._metaChanged.has(f.id) && f.status !== 'removed')
      .map((f) => ({
        id: f.id, serverId: f.serverId, groupId: f.groupId, name: this._itemName(f),
        category: f.category, description: f.description,
        [fn.groupId]: f.groupId, [fn.category]: f.category, [fn.description]: f.description,
      }));
  }

  clearChangedMeta() {
    this._metaChanged.clear();
  }

  // ===== 순서 =====
  /**
   * 화면에 보이는 순서 그대로, 서버에 저장된 파일만 (삭제 표시 제외).
   * 저장할 때 서버에 보내 정렬 순서(SORT_ORD)를 맞춤. 업로드 안 된 새 파일은 빠짐 → upload() 뒤에 부를 것
   * @returns {{ id, serverId, sortOrder }[]}  sortOrder 는 1부터. field-sort-order 이름으로도 같은 값
   */
  getOrder() {
    const fn = this.fieldNames;
    return this._activeFiles()
      .filter((f) => f.serverId != null)
      .map((f, i) => ({ id: f.id, serverId: f.serverId, sortOrder: i + 1, [fn.sortOrder]: i + 1 }));
  }

  /** ↑↓로 순서를 바꿨는지 (저장 후 clearOrderChanged) */
  get isOrderChanged() { return this._orderChanged; }
  clearOrderChanged() { this._orderChanged = false; }

  // 그리드·카드 안의 문서종류 select / 설명 input 이 바뀌었을 때 (입력 중이 아니라 확정됐을 때만 → 포커스 안 잃음)
  _onMetaChange(e) {
    const el = e.target;
    if (el.dataset.cat !== undefined) this.setFileMeta(el.dataset.cat, { category: el.value }, true);
    else if (el.dataset.desc !== undefined) this.setFileMeta(el.dataset.desc, { description: el.value.trim() }, true);
  }

  // ===== <form> 연동 =====
  // form-name="atchFileId" 이면 일반 form 전송에 그룹아이디가 그 이름으로 실림.
  // form-delete-name="deleteFileIds" 이면 삭제 표시한 서버 파일 ID 들도 콤마로 실림.
  // required / min-files 를 못 채우면 form 의 기본 검사(reportValidity)에서 막힘
  _syncForm() {
    const ints = this._internals;
    const formName = this.getAttribute('form-name');
    if (!ints || !ints.setFormValue || !formName) return;
    const data = new FormData();
    data.append(formName, this.groupId ?? '');
    const delName = this.getAttribute('form-delete-name');
    if (delName) data.append(delName, this._removedExisting.map((f) => f.serverId).join(','));
    const orderName = this.getAttribute('form-order-name');
    if (orderName) data.append(orderName, this.getOrder().map((o) => o.serverId).join(','));
    ints.setFormValue(data);

    const v = this.validate();
    const blocking = v.errors.find((er) => er.code === 'required' || er.code === 'min-files');
    if (blocking) ints.setValidity({ valueMissing: true }, blocking.message, this.variant === 'grid' ? this.$gridRoot : this.$panel);
    else ints.setValidity({});
  }

  // ===== 다운로드 =====
  // 주소 우선순위: 파일별 downloadUrl(loadExisting·업로드 응답) → download-url 템플릿
  // 아직 업로드 안 한 새 파일은 서버 주소가 없으니 브라우저에 있는 원본을 그대로 저장

  /** download-url 속성·downloader·파일별 downloadUrl 중 하나라도 있으면 다운로드 UI를 켬 */
  get downloadEnabled() {
    return !!(this.getAttribute('download-url') || this.downloader || this._files.some((f) => f.downloadUrl));
  }

  getDownloadUrl(id) {
    const item = this._files.find((f) => f.id === id);
    return item ? this._downloadUrlOf(item) : null;
  }

  async downloadFile(id) {
    const item = this._files.find((f) => f.id === id);
    if (item && this._canDownload(item)) await this._download([item]);
  }

  /** 그리드에서 체크한 파일 다운로드. 체크가 없으면 삭제 표시 뺀 전체 */
  async downloadSelected() {
    const picked = this._selected.size ? this._files.filter((f) => this._selected.has(f.id)) : this._activeFiles();
    await this._download(picked.filter((f) => this._canDownload(f)));
  }

  _downloadUrlOf(item) {
    if (item.downloadUrl) return item.downloadUrl;
    const tpl = this.getAttribute('download-url');
    return tpl && item.serverId != null ? safeUrl(this._fillUrl(tpl, item)) : null;
  }

  _fillUrl(tpl, item) {
    return tpl
      .replace(/\{id\}/g, encodeURIComponent(item?.serverId ?? ''))
      .replace(/\{groupId\}/g, encodeURIComponent(item?.groupId ?? this.groupId ?? ''));
  }

  _canDownload(item) {
    if (item.status === 'uploading') return false;
    return !!(this.downloader || item.file || this._downloadUrlOf(item));
  }

  async _download(items) {
    if (!items.length) return;
    const ids = items.map((f) => f.id);
    // 서버에 있는 파일이 2개 이상이고 download-zip-url이 있으면 ZIP 한 번으로
    const zipTpl = this.getAttribute('download-zip-url');
    const serverItems = items.filter((f) => f.serverId != null);
    const zipUrl = zipTpl && !this.downloader && serverItems.length > 1
      ? `${this._fillUrl(zipTpl, null)}${zipTpl.includes('?') ? '&' : '?'}ids=${serverItems.map((f) => encodeURIComponent(f.serverId)).join(',')}`
      : null;

    const ev = new CustomEvent('file-download', {
      detail: { ids, files: items.map((f) => ({ ...f })), url: zipUrl || (items.length === 1 ? this._downloadUrlOf(items[0]) : null) },
      bubbles: true, composed: true, cancelable: true,
    });
    if (!this.dispatchEvent(ev)) return;

    try {
      if (this.downloader) {
        for (const it of items) await this.downloader({ ...it, downloadUrl: this._downloadUrlOf(it) });
        return;
      }
      const rest = zipUrl ? items.filter((f) => f.serverId == null) : items;
      if (zipUrl) await this._saveUrl(zipUrl, `${this.label}.zip`);
      for (const [i, it] of rest.entries()) {
        // 브라우저가 연속 다운로드를 막지 않게 조금씩 띄움
        if (i > 0 || zipUrl) await new Promise((r) => setTimeout(r, 300));
        const url = this._downloadUrlOf(it);
        if (url) await this._saveUrl(url, this._itemName(it));
        else if (it.file) this._saveBlob(it.file, this._itemName(it));
      }
    } catch (err) {
      this._emit('download-error', { ids, error: err && err.message ? err.message : String(err) });
    }
  }

  // 헤더(토큰 등)가 없으면 링크로 바로 받음 — 큰 파일도 메모리에 안 올리고 브라우저가 직접 저장.
  // 헤더가 있으면 링크로는 못 실으니 fetch로 받아서 저장 (파일명은 Content-Disposition에서)
  // el.headers(인증 토큰)를 붙여도 되는 주소인지: 지금 화면과 같은 서버이거나, 개발자가 속성에 직접 적은 서버만.
  // 파일별 downloadUrl 이 외부 저장소(S3 등)를 가리키면 토큰 없이 받음
  _headersFor(url) {
    const originOf = (u) => { try { return new URL(u, document.baseURI).origin; } catch (_) { return null; } };
    const trusted = ['action', 'presign-endpoint', 'download-url', 'download-zip-url']
      .map((a) => this.getAttribute(a)).filter(Boolean).map(originOf);
    return [window.location.origin, ...trusted].includes(originOf(url)) ? { ...this.headers } : {};
  }

  async _saveUrl(url, fallbackName) {
    const headers = this._headersFor(url);
    if (!Object.keys(headers).length) {
      const a = document.createElement('a');
      a.href = url;
      a.download = '';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    const res = await fetch(url, { headers });
    if (!res.ok) throw this._httpError(res.status, 'download', await res.text().catch(() => ''));
    if (res.redirected && /text\/html/.test(res.headers.get('Content-Type') || '')) throw this._loginPageError('download');
    this._saveBlob(await res.blob(), cleanName(filenameFromDisposition(res.headers.get('Content-Disposition'))) || fallbackName);
  }

  _saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ===== 집계·검증용 공통 함수 =====
  // 기준은 "저장 후 남을 파일" = 삭제 표시 제외. 제한 검사·하단 요약·호스트 코드가 모두 이 값을 씀

  /** 전체 용량(byte), 삭제 표시 제외 */
  get totalSize() { return this._sumSize(this._activeFiles()); }
  /** 파일 개수, 삭제 표시 제외 */
  get totalRowSize() { return this._activeFiles().length; }
  /** 아직 서버에 저장 안 된 새 파일 개수 (대기·업로드중·실패) */
  get newRowSize() { return this._newFiles().length; }
  /** 아직 서버에 저장 안 된 새 파일 용량(byte) */
  get newSize() { return this._sumSize(this._newFiles()); }
  /** 삭제 표시된 기존 파일 개수 (저장 시 서버에서 지울 것) */
  get removedRowSize() { return this._files.filter((f) => f.status === 'removed').length; }
  /** 업로드 실패 파일 개수 */
  get errorRowSize() { return this._files.filter((f) => f.status === 'error').length; }
  /** 더 넣을 수 있는 개수 (max-files 없으면 Infinity) */
  get remainingRowSize() { return this.maxFiles ? Math.max(0, this.maxFiles - this.totalRowSize) : Infinity; }
  /** 더 넣을 수 있는 용량(byte) (max-total-size 없으면 Infinity) */
  get remainingSize() { return this.maxTotalSize ? Math.max(0, this.maxTotalSize - this.totalSize) : Infinity; }
  /** 업로드 진행 중인지 */
  get isUploading() { return this._queued.size > 0 || this._files.some((f) => f.status === 'uploading'); }
  /** 화면을 연 뒤 바뀐 게 있는지 (새 파일 추가 or 기존 파일 삭제 표시) — "저장 안 하고 나가기" 확인 등에 */
  get isDirty() { return this.newRowSize > 0 || this.removedRowSize > 0 || this._metaChanged.size > 0 || this._orderChanged || this._files.some((f) => f.status === 'success'); }

  /** 위 값들을 한 번에 */
  getSummary() {
    return {
      totalSize: this.totalSize,
      totalRowSize: this.totalRowSize,
      newSize: this.newSize,
      newRowSize: this.newRowSize,
      removedRowSize: this.removedRowSize,
      errorRowSize: this.errorRowSize,
      remainingSize: this.remainingSize,
      remainingRowSize: this.remainingRowSize,
      isUploading: this.isUploading,
      isDirty: this.isDirty,
    };
  }

  /**
   * 저장 전 검증. 통과 못 한 항목을 모두 모아서 돌려줌 (message = 첫 번째 사유, 바로 alert 해도 되게)
   *   options.required  최소 1개 필수        (기본: required 속성)
   *   options.minFiles  최소 개수            (기본: min-files 속성)
   *   options.uploaded  true면 아직 업로드 안 된 새 파일이 있어도 실패 — upload() 다음에 확인용
   * 수정불가 화면에서는 사용자가 고칠 수 없으므로 속성으로 정한 제한(필수·개수·용량·문서종류)은 보지 않음
   * @returns {{ valid: boolean, message: string, errors: { code: string, message: string }[] }}
   */
  validate(options = {}) {
    const ro = this.readonly;
    const required = options.required ?? (!ro && this.hasAttribute('required'));
    const minFiles = options.minFiles ?? (ro ? null : this._px('min-files'));
    const count = this.totalRowSize;
    const errors = [];
    const add = (code, message) => errors.push({ code, message });
    const label = this.label;

    if (this.isUploading) add('uploading', this._t('vUploading'));
    if (required && count === 0) add('required', this._t('vRequired', { label }));
    if (minFiles && count > 0 && count < minFiles) add('min-files', this._t('vMinFiles', { label, n: minFiles, count }));
    if (!ro && this.maxFiles && count > this.maxFiles) add('max-files', this._t('vMaxFiles', { label, n: this.maxFiles, count }));
    if (!ro && this.maxTotalSize && this.totalSize > this.maxTotalSize) {
      add('max-total-size', this._t('vMaxTotal', { size: this._size(this.maxTotalSize), now: this._size(this.totalSize) }));
    }
    if (!ro && this.hasAttribute('category-required') && this.categoryList.length) {
      const missing = this._activeFiles().filter((f) => !f.category).length;
      if (missing > 0) add('category-required', this._t('vCategory', { label: this.categoryLabel, n: missing }));
    }
    if (this.errorRowSize > 0) add('upload-error', this._t('vUploadError', { n: this.errorRowSize }));
    if (options.uploaded) {
      const notUploaded = this._files.filter((f) => f.status === 'pending').length;
      if (notUploaded > 0) add('not-uploaded', this._t('vNotUploaded', { n: notUploaded }));
    }

    return { valid: errors.length === 0, message: errors[0]?.message || '', errors };
  }

  _activeFiles() { return this._files.filter((f) => f.status !== 'removed'); }
  _newFiles() { return this._files.filter((f) => f.status === 'pending' || f.status === 'uploading' || f.status === 'error'); }
  _sumSize(list) { return list.reduce((sum, f) => sum + this._itemSize(f), 0); }
  _itemName(item) { return item.file ? item.file.name : cleanName(item.name); }
  _itemSize(item) { return item.file ? item.file.size : (item.size || 0); }

  /**
   * 대기 중인 새 파일(+전에 실패한 파일) 업로드.
   * options.modal       진행률 팝업 표시 여부 (기본: progress-modal 속성). uploadAll()은 false로 부르고 팝업을 하나로 합침
   * options.onProgress  (loaded, total, done, count) 전체 배치 진행률 콜백
   * options.only        이 id 들만 올림 (retryFile 이 씀)
   *
   * 한 번에 max-concurrent 개(기본 3)씩만 동시에 올리고, 나머지는 "대기"로 줄 세움.
   * 그룹아이디가 아직 없으면 첫 파일만 먼저 올려 발급받고, 나머지는 그 그룹아이디로 올림.
   * 끝나면 { groupId, files } 를 돌려줌 → 글 저장에 groupId 를 그대로 쓰면 됨
   * 진행 중 cancelUpload(id) / cancelAll() 로 멈출 수 있음 (멈춘 파일은 "신규"로 돌아가 다시 올릴 수 있음)
   */
  async upload(options = {}) {
    // 'existing'(이미 서버에 저장된) 항목은 다시 올리지 않음 — 새로 추가됐거나(pending), 전에 실패한 것만.
    // 이미 다른 upload() 가 올리고 있거나 줄 서 있는 파일은 빼서 두 번 올라가지 않게
    const pending = this._files.filter((f) => (f.status === 'pending' || f.status === 'error')
      && !this._queued.has(f.id)
      && (!options.only || options.only.includes(f.id)));
    if (pending.length === 0) return this._uploadResult();

    const showModal = options.modal ?? this.progressModal;
    const totals = new Map(pending.map((item) => [item.id, this._itemSize(item) || 1]));
    const loaded = new Map(pending.map((item) => [item.id, 0]));
    let doneCount = 0;

    const reportAggregate = () => {
      const sum = [...loaded.values()].reduce((a, b) => a + b, 0);
      const total = [...totals.values()].reduce((a, b) => a + b, 0);
      options.onProgress?.(sum, total, doneCount, pending.length);
      if (!showModal) return;
      const pct = total ? Math.min(100, Math.round((sum / total) * 100)) : 100;
      this._updateProgressModal(doneCount, pending.length, pct);
    };

    if (showModal) this._showProgressModal(pending.length);

    // 동시 업로드 수 제한: 일꾼 N명이 줄에서 하나씩 꺼내 올림
    pending.forEach((item) => this._queued.add(item.id));
    this._renderFileList(); // 줄 선 파일은 "대기"로 표시
    let next = 0;
    const worker = async () => {
      while (next < pending.length) {
        const item = pending[next++];
        // 줄 서 있는 동안 취소됐거나(cancelUpload) 지워졌으면 건너뜀
        if (!this._queued.has(item.id) || !this._files.includes(item)) {
          totals.delete(item.id);
          loaded.delete(item.id);
          continue;
        }
        await this._uploadInGroup(item, (l, t) => {
          loaded.set(item.id, l);
          if (t) totals.set(item.id, t);
          reportAggregate();
        });
        this._queued.delete(item.id);
        doneCount += 1;
        reportAggregate();
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(this.maxConcurrent, pending.length) }, worker));
    } finally {
      pending.forEach((item) => this._queued.delete(item.id));
      if (showModal) this._hideProgressModal();
      this._renderFileList();
    }
    this._emit('upload-complete', { results: this.getFiles(), groupId: this.groupId });
    return this._uploadResult();
  }

  _uploadResult() { return { groupId: this.groupId, files: this.getFiles() }; }

  // 그룹아이디가 없을 때 여러 파일을 동시에 보내면 서버가 파일마다 다른 그룹아이디를 발급함.
  // 그래서 한 파일이 받아 올 때까지 나머지는 기다림 (그 파일이 실패·취소되면 다음 파일이 이어받음)
  async _uploadInGroup(item, onAggregate) {
    while (this.groupId === null && !this._noGroup) {
      if (this._groupGate) {
        await this._groupGate;
        if (!this._queued.has(item.id) || !this._files.includes(item)) return; // 기다리는 동안 취소·삭제됨
        continue;
      }
      let open;
      this._groupGate = new Promise((r) => { open = r; });
      try {
        await this._uploadOne(item, onAggregate);
        if (item.status === 'success' && this.groupId === null) this._noGroup = true;
      } finally {
        this._groupGate = null;
        open();
      }
      return;
    }
    await this._uploadOne(item, onAggregate);
  }

  /** 업로드 중이거나 줄 서 있는 파일 하나 취소. 그 파일은 "신규"로 돌아감 */
  cancelUpload(id) {
    const item = this._files.find((f) => f.id === id);
    if (!item) return;
    const ctrl = this._aborts.get(id);
    if (ctrl) ctrl.abort(); // 올리는 중 → 요청 중단 (_uploadOne 이 "신규"로 되돌림)
    else if (this._queued.delete(id)) { // 아직 차례가 안 옴 → 줄에서만 뺌
      this._emit('upload-cancel', { id, file: item.file });
      this._renderFileList();
    }
  }

  /** 진행 중인 업로드 전부 취소 (진행률 팝업의 "업로드 취소" 버튼과 같음) */
  cancelAll() {
    [...this._queued].forEach((id) => this.cancelUpload(id));
    [...this._aborts.keys()].forEach((id) => this.cancelUpload(id));
  }

  _onCancelClick(e) {
    const btn = e.target.closest('[data-cancel]');
    if (btn) this.cancelUpload(btn.dataset.cancel);
  }

  // ---- 내부: 업로드 실행 ----
  // onAggregate: upload() 전체 배치의 진행률 모달 갱신용 (개별 파일 UI 진행률과 별개)
  async _uploadOne(item, onAggregate) {
    item.status = 'uploading';
    item.progress = 0;
    item.error = null;
    const ctrl = new AbortController();
    this._aborts.set(item.id, ctrl);
    this._scheduleRender();
    this._emit('upload-start', { id: item.id, file: item.file });

    const onProgress = (loaded, total) => {
      item.progress = total ? Math.round((loaded / total) * 100) : 0;
      this._paintProgress(item);
      this._emit('upload-progress', { id: item.id, file: item.file, loaded, total, percent: item.progress });
      if (onAggregate) onAggregate(loaded, total);
    };

    try {
      let response;
      if (this.uploader) {
        // 직접 만든 업로더는 세 번째 인자 signal 로 취소를 받음 (fetch(url, { signal }) 등에 넘기면 됨)
        response = await Promise.race([
          this.uploader(item, onProgress, ctrl.signal),
          new Promise((_, rej) => ctrl.signal.addEventListener('abort', () => rej(abortError()))),
        ]);
      } else if (this.mode === 'presigned') {
        response = await this._uploadPresigned(item, onProgress, ctrl.signal);
      } else if (this.mode === 'multipart') {
        response = await this._uploadMultipart(item, onProgress, ctrl.signal);
      } else {
        // manual 모드: 네트워크 호출 없이 선택만 관리. 업로드는 호스트가 el.uploader를 설정해야 함.
        throw new Error('mode=manual 입니다. el.uploader 를 지정하거나 action/presign-endpoint 속성을 설정하세요.');
      }
      item.status = 'success';
      item.progress = 100;
      item.response = response;

      // 서버 응답에서 파일식별자/그룹아이디 추출 (필드명이 프로젝트마다 다르면 responseIdMapper로 매핑)
      const mapped = this.responseIdMapper
        ? this.responseIdMapper(response) || {}
        : { serverId: response?.id, groupId: response?.[this.fieldNames.groupId] ?? response?.groupId, downloadUrl: response?.downloadUrl };
      if (mapped.serverId != null) item.serverId = mapped.serverId;
      else if (!this.uploader) console.warn('[file-upload] 업로드 응답에서 파일아이디를 찾지 못했습니다. 필드 이름이 id 가 아니면 responseIdMapper 로 알려 주세요.', response);
      if (mapped.downloadUrl) item.downloadUrl = safeUrl(mapped.downloadUrl);
      if (mapped.groupId != null && mapped.groupId !== this.groupId) this.groupId = mapped.groupId;
      if (mapped.groupId != null) item.groupId = mapped.groupId;

      this._emit('upload-success', { id: item.id, file: item.file, response, serverId: item.serverId, groupId: item.groupId });
    } catch (err) {
      if (ctrl.signal.aborted) {
        // 취소: 실패가 아니라 올리기 전 상태("신규")로 되돌림 → 다시 올리거나 지울 수 있음
        item.status = 'pending';
        item.progress = 0;
        item.error = null;
        this._emit('upload-cancel', { id: item.id, file: item.file });
      } else {
        item.status = 'error';
        item.error = err && err.message ? err.message : String(err);
        this._emit('upload-error', { id: item.id, file: item.file, error: item.error });
      }
    } finally {
      this._aborts.delete(item.id);
    }
    this._scheduleRender();
  }

  // 파일이 많을 때 시작·완료마다 목록 전체를 그리지 않도록 화면 갱신 한 번에 모아서 그림
  _scheduleRender() {
    if (this._renderTimer) return;
    this._renderTimer = setTimeout(() => {
      this._renderTimer = null;
      this._renderFileList();
    }, 50);
  }

  // 진행률은 그 파일의 숫자와 막대만 고침
  _paintProgress(item) {
    const row = this.shadowRoot.querySelector(`[data-row="${item.id}"], .file-tile[data-id="${item.id}"]`);
    const pill = row?.querySelector('.status-pill.uploading');
    if (!pill) return; // 아직 안 그려졌으면 곧 _scheduleRender 가 그림
    pill.textContent = this._t('sUploading', { p: item.progress });
    const bar = row.querySelector('.file-tile-progress-fill');
    if (bar) bar.style.width = `${item.progress}%`;
  }

  // upload-timeout: 보내는 중에 정해진 시간 동안 "진행이 없으면" 실패 처리 (큰 파일이 천천히 올라가는 건 끊지 않음)
  // 다 보낸 뒤에는 서버가 저장하는 시간이므로 response-timeout 을 따로 씀. 여기서 끊으면 저장된 파일이 "실패"로 보여 두 번 올리게 됨
  // headers 만 보냄. el.headers(인증 토큰)는 우리 서버로 보낼 때만 부르는 쪽에서 넣어 줌 → S3 등 외부 저장소로 새지 않음
  _xhrUpload(url, method, body, headers, onProgress, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) { reject(abortError()); return; }
      const xhr = new XMLHttpRequest();
      signal?.addEventListener('abort', () => { clearTimeout(timer); xhr.abort(); reject(abortError()); });
      xhr.open(method || 'POST', url, true);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));

      let timer = null;
      const done = () => clearTimeout(timer);
      const arm = (limit) => {
        clearTimeout(timer);
        if (!limit) return;
        timer = setTimeout(() => {
          xhr.abort();
          reject(new Error(this._t('timeout', { n: limit })));
        }, limit * 1000);
      };

      xhr.upload.onprogress = (e) => {
        arm(this.uploadTimeout);
        if (e.lengthComputable) onProgress(e.loaded, e.total);
      };
      xhr.upload.onload = () => arm(this.responseTimeout);
      xhr.onload = () => {
        done();
        if (xhr.status >= 200 && xhr.status < 300) {
          let parsed = xhr.responseText;
          try { parsed = JSON.parse(xhr.responseText); } catch (_) { /* 텍스트 그대로 */ }
          resolve(parsed);
        } else {
          reject(this._httpError(xhr.status, 'upload', xhr.responseText));
        }
      };
      xhr.onerror = () => { done(); reject(new Error(this._t('network'))); };
      arm(this.uploadTimeout);
      xhr.send(body);
    });
  }

  // 401/403 은 "로그인 만료·권한 없음"으로 알려서 호스트가 재로그인 안내를 할 수 있게 함 (auth-error 이벤트)
  // 그 밖의 4xx 는 서버가 보낸 사유(body)가 있으면 그대로 보여 줌
  _httpError(status, phase, body = '') {
    if (status === 401 || status === 403) {
      // 여러 파일이 한꺼번에 실패해도 이벤트는 한 번만
      const now = Date.now();
      if (!this._lastAuthError || now - this._lastAuthError > 3000) {
        this._lastAuthError = now;
        this._emit('auth-error', { status, phase });
      }
      return new Error(this._t(status === 401 ? 'loginExpired' : 'noPermission'));
    }
    return new Error(serverMessage(status, body) || this._t(`${phase}Failed`, { status }));
  }

  // 업로드 요청에 같이 보낼 값: 그룹아이디 + 문서종류·설명(있을 때). 이름은 field-* 속성으로 바꿀 수 있음
  _extraFields(item) {
    const fn = this.fieldNames;
    const extra = {};
    if (this.groupId) extra[fn.groupId] = this.groupId;
    if (item.category) extra[fn.category] = item.category;
    if (item.description) extra[fn.description] = item.description;
    // 화면에 보이는 순서(1부터, 삭제 표시 제외). 나중에 ↑↓로 바꾸면 저장할 때 getOrder() 로 다시 맞춤
    extra[fn.sortOrder] = this._activeFiles().indexOf(item) + 1;
    return extra;
  }

  _uploadMultipart(item, onProgress, signal) {
    const action = this.getAttribute('action');
    if (!action) throw new Error('mode=multipart 에는 action 속성이 필요합니다.');
    const method = this.getAttribute('method') || 'POST';
    const formData = new FormData();
    // 그룹아이디가 있으면 같이 보냄 — 서버는 이 값으로 기존 그룹에 붙이거나, 없으면 새로 발급해 응답에 담아 돌려줌.
    // 파일보다 앞에 두어야 서버가 파일을 받기 전에 권한을 확인할 수 있음
    Object.entries(this._extraFields(item)).forEach(([k, v]) => formData.append(k, v));
    formData.append(this.fieldName, item.file, item.file.name);
    return this._xhrUpload(action, method, formData, this.headers || {}, onProgress, signal)
      .then((res) => this._checkResponse(res, 'upload'));
  }

  // 로그인이 풀리면 서버가 오류 대신 로그인 페이지(HTML)를 200 으로 주는 경우가 많음. 성공으로 치면 저장 안 된 파일이 "완료"가 됨
  _checkResponse(res, phase) {
    if (typeof res === 'string' && /^\s*</.test(res)) throw this._loginPageError(phase);
    return res;
  }
  _loginPageError(phase) {
    this._httpError(401, phase); // auth-error 이벤트
    return new Error(this._t('badResponse'));
  }

  async _uploadPresigned(item, onProgress, signal) {
    const endpoint = this.getAttribute('presign-endpoint');
    if (!endpoint) throw new Error('mode=presigned 에는 presign-endpoint 속성이 필요합니다.');

    const body = this.presignRequestBuilder
      ? this.presignRequestBuilder(item.file, this.groupId)
      : { filename: item.file.name, contentType: item.file.type, size: item.file.size, ...this._extraFields(item) };

    // 시간 제한용 + 사용자 취소(signal)를 함께 받는 컨트롤러
    const ctrl = new AbortController();
    const timer = this.uploadTimeout ? setTimeout(() => ctrl.abort(), this.uploadTimeout * 1000) : null;
    const onCancel = () => ctrl.abort();
    signal?.addEventListener('abort', onCancel);
    let presignRes;
    try {
      presignRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.headers },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
    } catch (err) {
      if (signal?.aborted) throw abortError();
      throw new Error(ctrl.signal.aborted ? this._t('timeout', { n: this.uploadTimeout }) : this._t('network'));
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onCancel);
    }
    if (!presignRes.ok) throw this._httpError(presignRes.status, 'presign', await presignRes.text().catch(() => ''));
    const presign = this._checkResponse(await presignRes.text().then((s) => { try { return JSON.parse(s); } catch (_) { return s; } }), 'presign');
    const { url, method, headers: presignHeaders, fields } = presign || {};
    if (!url) throw new Error(this._t('badResponse'));

    if (fields) {
      // S3 POST 정책 스타일: 필드들 + 파일을 FormData 로 전송
      const formData = new FormData();
      Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
      formData.append('file', item.file);
      await this._xhrUpload(url, method || 'POST', formData, {}, onProgress, signal);
      return presign;
    }
    // 단순 PUT 업로드
    await this._xhrUpload(url, method || 'PUT', item.file, presignHeaders || {}, onProgress, signal);
    return presign; // 파일아이디·그룹아이디는 저장소가 아니라 주소를 발급한 우리 서버가 알려 줌
  }

  // ---- 렌더링 ----
  _reject(name, code, params) {
    this._rejected.push({ id: nextId(), name, code, params });
    this._emit('validate-error', { file: { name }, reason: this._t(code, params), code });
  }

  _renderRejected() {
    const html = this._rejected
      .map((r) => `
        <div class="rejected-item">
          ${ICONS.alert}
          <span>${this._escape(r.name)} — ${this._escape(this._t(r.code, r.params))}</span>
          <button data-dismiss="${r.id}" type="button" aria-label="${this._h('close')}">${ICONS.close}</button>
        </div>
      `)
      .join('');

    // 카드형/그리드형 둘 다에 반영 (둘 중 하나는 variant에 따라 hidden 처리되어 있음)
    [this.$rejectedList, this.$gridRejectedList].forEach((container) => {
      container.innerHTML = html;
      container.querySelectorAll('[data-dismiss]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._rejected = this._rejected.filter((r) => r.id !== btn.dataset.dismiss);
          this._renderRejected();
        });
      });
    });
  }

  // 두 레이아웃(variant)이 같은 this._files 를 보고 각자 알맞게 그린다
  _renderFileList() {
    const focused = this._focusKey();
    // 수정불가 화면에서 전부 "기존"이면 상태 표시는 의미가 없으니 숨김
    const noStatus = this.readonly && this._files.every((f) => f.status === 'existing');
    this.$gridRoot.classList.toggle('no-status', noStatus);
    this.$panel.classList.toggle('no-status', noStatus);

    if (this.variant === 'grid') {
      this._renderGridTable();
      this._renderGridHeader();
      this._updateDensity();
    } else {
      this._renderCardsList();
    }
    applyInlineCss(this.shadowRoot);
    this._restoreFocus(focused);
    // 다시 그리면서 마우스 올려둔 썸네일이 교체됐으면 띄워둔 확대 이미지도 닫음
    if (this._hoverThumb && !this._hoverThumb.isConnected) this._hideHoverPreview();
    this._syncForm();
  }

  // 목록을 다시 그리면 누르고 있던 요소가 새것으로 바뀌므로, 같은 파일의 같은 요소로 포커스를 되돌림 (키보드로 이어서 쓰게)
  _focusKey() {
    const el = this.shadowRoot.activeElement;
    if (!el || !(this.$gridBody.contains(el) || this.$fileList.contains(el))) return null;
    const attr = FOCUS_ATTRS.find((a) => el.hasAttribute(a));
    return attr ? { attr, id: el.getAttribute(attr) } : null;
  }
  _restoreFocus(key) {
    if (!key || this.shadowRoot.activeElement) return;
    const box = this.variant === 'grid' ? this.$gridBody : this.$fileList;
    // 삭제 → 되돌리기 버튼처럼 버튼이 바뀌었으면 같은 파일의 다른 버튼으로, 파일이 사라졌으면 추가 버튼으로
    const target = [key.attr, ...FOCUS_ATTRS].map((a) => box.querySelector(`[${a}="${key.id}"]`)).find(Boolean)
      || (this.variant === 'grid' ? this.$gridRoot.querySelector('[data-act="add"]') : box.querySelector('[data-add-tile]') || this.$dropzone);
    target.focus({ preventScroll: true });
  }

  // 문서종류 select (수정불가면 글자로)
  _categoryField(item, cls) {
    const name = this._escape(this._itemName(item));
    if (this.readonly || item.status === 'removed') {
      return `<span class="meta-text${item.category ? '' : ' empty'}">${this._escape(this.categoryName(item.category) || '-')}</span>`;
    }
    const list = this.categoryList.slice();
    // 저장된 코드가 지금 목록에 없으면(폐기된 코드 등) "선택"으로 보여 값이 사라진 것처럼 되므로 그대로 보여 줌
    if (item.category && !list.some((c) => c.code === item.category)) list.push({ code: item.category, name: item.category });
    const opts = list.map((c) => `<option value="${this._escape(c.code)}" ${c.code === item.category ? 'selected' : ''}>${this._escape(c.name)}</option>`).join('');
    const missing = this.hasAttribute('category-required') && !item.category ? ' missing' : '';
    return `<select class="${cls}${missing}" data-cat="${item.id}" aria-label="${name} ${this._escape(this.categoryLabel)}"><option value="">${this._escape(this._t('select'))}</option>${opts}</select>`;
  }

  // 설명 input (수정불가면 글자로)
  _descField(item) {
    if (this.readonly || item.status === 'removed') {
      return `<span class="meta-text${item.description ? '' : ' empty'}" title="${this._escape(item.description)}">${this._escape(item.description || '-')}</span>`;
    }
    return `<input class="desc-input" data-desc="${item.id}" value="${this._escape(item.description)}" maxlength="200" placeholder="${this._escape(this._t('typeHere', { label: this.describeLabel }))}" aria-label="${this._escape(this._itemName(item))} ${this._escape(this.describeLabel)}" />`;
  }

  // 상태 칩 옆 버튼: 실패 → ↻ 다시 올리기, 올리는 중·대기 → ✕ 취소
  _retryBtn(item) {
    const name = this._escape(this._itemName(item));
    if (item.status === 'error' && !this.readonly) {
      return `<button class="retry-btn" type="button" data-retry="${item.id}" title="${this._h('retry')}" aria-label="${name} ${this._h('retry')}">${ICONS.retry}</button>`;
    }
    if (item.status === 'uploading' || (item.status === 'pending' && this._queued.has(item.id))) {
      return `<button class="cancel-btn" type="button" data-cancel="${item.id}" title="${this._h('cancelUpload')}" aria-label="${name} ${this._h('cancelUpload')}">${ICONS.close}</button>`;
    }
    return '';
  }

  _renderCardsList() {
    // 파일이 있으면 위쪽 안내문구는 숨기고, 하단 요약 줄 + 끝의 "+" 타일로 대신함
    const hasFiles = this._files.length > 0;
    this.$dropzone.classList.toggle('compact', hasFiles);
    this.$cardsFooter.hidden = !hasFiles;
    if (hasFiles) this._renderFooter(this.$cardsLimits, this.$cardsSummary);

    const ro = this.readonly;
    const canAddMore = !ro && (this.multiple ? !this.maxFiles || this.totalRowSize < this.maxFiles : this.totalRowSize === 0);
    const addTile = hasFiles && canAddMore
      ? `<button class="add-tile" type="button" data-add-tile><span class="add-tile-icon">${ICONS.plus}</span>${this._h('addFile')}</button>`
      : '';

    // 파일 하나하나를 아이콘 타일로: 왼쪽→오른쪽으로 쌓이다가 폭이 차면 자동 줄바꿈
    const dlOn = this.downloadEnabled;
    this.$fileList.innerHTML = this._files
      .map((item) => {
        const name = this._itemName(item);
        const removed = item.status === 'removed';
        const dl = dlOn && this._canDownload(item);
        const actionBtn = ro ? '' : removed
          ? `<button class="file-tile-remove undo" data-undo="${item.id}" type="button" aria-label="${this._escape(name)} ${this._h('undo')}" title="${this._h('undo')}">${ICONS.undo}</button>`
          : `<button class="file-tile-remove" data-remove="${item.id}" type="button" aria-label="${this._escape(name)} ${this._h('delete')}" title="${this._h('delete')}">${ICONS.close}</button>`;
        const dlBtn = dl
          ? `<button class="file-tile-download" data-download="${item.id}" type="button" aria-label="${this._escape(name)} ${this._h('download')}" title="${this._h('download')}">${ICONS.download}</button>`
          : '';
        return `
          <div class="file-tile ${removed ? 'removed' : ''} ${item.status === 'error' ? 'error' : ''}" data-id="${item.id}" title="${this._escape(item.error ? `${name} — ${item.error}` : name)}">
            ${dlBtn}
            ${actionBtn}
            ${this._fileVisual(item, 'file-thumb', 'file-icon')}
            <div class="file-tile-name${dl ? ' dl-link' : ''}" ${dl ? `data-download="${item.id}"` : ''}>${this._escape(name)}</div>
            <div class="file-tile-size">${this._size(this._itemSize(item))}</div>
            ${this.categoryList.length ? `<div class="file-tile-cat">${this._categoryField(item, 'tile-cat')}</div>` : ''}
            <div class="file-tile-meta">${this._statusBadge(item)}${this._retryBtn(item)}</div>
            ${item.status === 'error' && item.error ? `<div class="file-tile-error">${this._escape(item.error)}</div>` : ''}
            ${item.status === 'uploading' ? `
              <div class="file-tile-progress">
                <div class="file-tile-progress-fill uploading" data-css="width:${item.progress}%"></div>
              </div>` : ''}
          </div>
        `;
      })
      .join('') + addTile;

    this.$fileList.querySelector('[data-add-tile]')?.addEventListener('click', () => this._onClickZone());
    this._updateDensity();
    this.$fileList.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => this.removeFile(btn.dataset.remove));
    });
    this.$fileList.querySelectorAll('[data-undo]').forEach((btn) => {
      btn.addEventListener('click', () => this.restoreFile(btn.dataset.undo));
    });
    this.$fileList.querySelectorAll('[data-download]').forEach((el) => {
      el.addEventListener('click', () => this.downloadFile(el.dataset.download));
    });
  }

  // 반응형 크기 단계
  // - height 지정 시: 가장 큰 크기부터 실제로 넣어보고, 넘치면 한 단계씩 작게. 가장 작아도 넘치면 스크롤
  //   (목록 영역 높이는 height로 고정돼 있어서 크기를 바꿔도 영역이 변하지 않음 → 왔다갔다 하지 않음)
  // - height 없을 때(카드형): 기본 크기로 2줄을 넘으면 dense
  _updateDensity() {
    this._fitTiers(this.$gridRoot, this.$gridDropzone, ['dense'], this.variant === 'grid' && this.height && !this._expanded);

    const list = this.$fileList;
    if (this.variant !== 'cards' || !list.children.length || !list.clientWidth) {
      list.classList.remove('dense', 'mini');
      return;
    }
    if (this.height) {
      this._fitTiers(list, list, ['dense', 'mini'], true);
    } else {
      list.classList.remove('mini');
      const perRow = Math.max(1, Math.floor((list.clientWidth - 4 + 8) / (124 + 8)));
      list.classList.toggle('dense', list.children.length > perRow * 2);
    }
  }

  // target에 tiers 클래스를 작은 쪽으로 하나씩 적용해 보며 scroller가 넘치지 않는 가장 큰 단계를 고름
  _fitTiers(target, scroller, tiers, enabled) {
    tiers.forEach((t) => target.classList.remove(t));
    if (!enabled || !scroller.clientHeight) return;
    const overflows = () => scroller.scrollHeight > scroller.clientHeight + 1;
    for (const t of tiers) {
      if (!overflows()) return;
      tiers.forEach((x) => target.classList.toggle(x, x === t));
    }
  }

  // ---- variant="grid" 렌더링 ----
  // 하단 요약 줄 (카드형·그리드형 공통): 왼쪽 = 제한 조건(옅게), 오른쪽 = 현재 개수·용량
  _renderFooter(limitsEl, summaryEl) {
    const count = this.totalRowSize;
    const totalSize = this.totalSize;
    const maxPart = this.maxTotalSize ? ` / ${this._size(this.maxTotalSize)}` : '';
    const overLimit = !!(this.maxTotalSize && totalSize > this.maxTotalSize);
    summaryEl.classList.toggle('over-limit', overLimit);
    summaryEl.innerHTML =
      `${this._escape(this._t('count', { n: count })).replace(String(count), '<b>$&</b>')}<span class="sep">·</span><span class="size"><b>${this._size(totalSize)}</b>${maxPart}</span>`;

    // 짧게 보여주고, 전체는 마우스를 올리면 보임
    const short = (list, n) => `${list.slice(0, n).join(', ')}${list.length > n ? this._t('etc') : ''}`;
    const acc = this.acceptList;
    const ex = this.excludeList;
    const minFiles = this._px('min-files');
    // 수정불가면 첨부 제한 안내는 의미가 없으니 비움
    const limits = this.readonly ? [] : [
      this.hasAttribute('required') && (minFiles > 1 ? this._t('requiredN', { n: minFiles }) : this._t('required')),
      acc.length && this._t('only', { list: short(acc, 3) }).replace('など のみ', 'などのみ'), // 일본어끼리는 띄우지 않는다
      this.maxSize && this._t('perFile', { size: this._size(this.maxSize) }),
      this.maxFiles && this._t('maxFiles', { n: this.maxFiles }),
      ex.length && this._t('notList', { list: short(ex, 2) }),
    ].filter(Boolean);
    const fullLimits = [
      this.hasAttribute('required') && (minFiles > 1 ? this._t('requiredN', { n: minFiles }) : this._t('required')),
      acc.length && this._t('allowed', { list: acc.join(', ') }),
      this.maxSize && this._t('perFile', { size: this._size(this.maxSize) }),
      this.maxFiles && this._t('maxFiles', { n: this.maxFiles }),
      this.maxTotalSize && this._t('maxTotal', { size: this._size(this.maxTotalSize) }),
      ex.length && this._t('blocked', { list: ex.join(', ') }),
    ].filter(Boolean).join('\n');
    limitsEl.innerHTML = limits.length
      ? `${ICONS.info}<span title="${this._escape(fullLimits)}">${this._escape(limits.join(' · '))}</span>`
      : '';
  }

  _renderGridHeader() {
    this.$gridLabel.innerHTML = `${this._escape(this.label)}${this.hasAttribute('required') && !this.readonly ? `<span class="req" aria-label="${this._h('required')}">*</span>` : ''}`;
    this._renderFooter(this.$gridLimits, this.$gridSummary);

    const toolbar = this.$gridRoot.querySelector('.grid-toolbar');
    const selCount = this._selected.size;
    toolbar.querySelector('[data-act="delete-selected"]').disabled = selCount === 0;
    toolbar.querySelector('[data-act="move-up"]').disabled = selCount !== 1;
    toolbar.querySelector('[data-act="move-down"]').disabled = selCount !== 1;
    toolbar.querySelector('[data-act="delete-all"]').disabled = !this._files.some((f) => f.status !== 'removed');

    // 다운로드 버튼: 다운로드 설정이 있을 때만 보임. 체크한 게 있으면 그것만, 없으면 전체
    const dlBtn = toolbar.querySelector('[data-act="download"]');
    dlBtn.hidden = !this.downloadEnabled;
    const dlTargets = selCount ? this._files.filter((f) => this._selected.has(f.id)) : this._activeFiles();
    dlBtn.disabled = !dlTargets.some((f) => this._canDownload(f));
    dlBtn.title = selCount ? this._t('downloadSelected', { n: selCount }) : this._t('downloadAll');
  }

  _renderGridTable() {
    const rows = this._files;
    const dlOn = this.downloadEnabled;
    const ro = this.readonly;
    // 수정불가 + 다운로드 없음이면 체크박스는 쓸 데가 없으니 열째로 숨김
    this.$gridRoot.classList.toggle('no-chk', ro && !dlOn);
    const hasCat = this.categoryList.length > 0;
    const hasDesc = this.describe;
    // 업로드 진행 중에도 계속 다시 그리므로, 입력 중인 설명칸은 글자·커서를 그대로 살려 둠
    const active = this.shadowRoot.activeElement;
    const typing = active && active.dataset && active.dataset.desc !== undefined
      ? { id: active.dataset.desc, value: active.value, start: active.selectionStart, end: active.selectionEnd }
      : null;
    this.$gridRoot.classList.toggle('show-cat', hasCat);
    this.$gridRoot.classList.toggle('show-desc', hasDesc);
    this.$gridRoot.querySelector('th.c-cat').textContent = this.categoryLabel;
    this.$gridRoot.querySelector('th.c-desc').textContent = this.describeLabel;

    this.$gridBody.innerHTML = rows.length === 0
      ? `<tr><td colspan="7"><div class="grid-empty"><div class="grid-empty-icon">${ICONS.inbox}</div>${this._escape(this._t(ro ? 'emptyReadonly' : 'empty'))}</div></td></tr>`
      : rows.map((item, idx) => {
        const name = this._itemName(item);
        const selected = this._selected.has(item.id);
        const removed = item.status === 'removed';
        const dl = dlOn && this._canDownload(item);
        const checkboxOrUndo = removed
          ? ro ? '' : `<button class="grid-undo-btn" type="button" data-undo="${item.id}" title="${this._h('undo')}" aria-label="${this._escape(name)} ${this._h('undo')}">${ICONS.undo}</button>`
          : `<input type="checkbox" data-row-check="${item.id}" ${selected ? 'checked' : ''} aria-label="${this._escape(name)} ${this._h('select')}" />`;
        return `
          <tr data-row="${item.id}" class="${selected ? 'selected' : ''} ${removed ? 'removed' : ''}">
            <td class="c-no">${idx + 1}</td>
            <td class="c-chk">${checkboxOrUndo}</td>
            <td class="c-status"><span class="status-cell">${this._statusBadge(item)}${this._retryBtn(item)}</span></td>
            <td class="c-name"><div class="grid-filename">${this._fileVisual(item, 'grid-filename-thumb', 'grid-filename-icon')}<span class="grid-filename-text${dl ? ' dl-link' : ''}" ${dl ? `data-download="${item.id}" role="button" tabindex="0"` : ''} title="${this._escape(dl ? `${name} (${this._t('download')})` : name)}">${this._escape(name)}</span></div>${item.status === 'error' && item.error ? `<div class="row-error">${this._escape(item.error)}</div>` : ''}</td>
            <td class="c-cat">${hasCat ? this._categoryField(item, 'grid-cat') : ''}</td>
            <td class="c-desc">${hasDesc ? this._descField(item) : ''}</td>
            <td class="c-size">${this._size(this._itemSize(item))}</td>
          </tr>
        `;
      }).join('');

    if (typing) {
      const input = this.$gridBody.querySelector(`input[data-desc="${typing.id}"]`);
      if (input) {
        input.value = typing.value;
        input.focus();
        input.setSelectionRange(typing.start, typing.end);
      }
    }

    this.$gridBody.querySelectorAll('[data-row-check]').forEach((chk) => {
      chk.addEventListener('change', () => this._toggleSelect(chk.dataset.rowCheck, chk.checked));
    });
    this.$gridBody.querySelectorAll('[data-undo]').forEach((btn) => {
      btn.addEventListener('click', () => this.restoreFile(btn.dataset.undo));
    });
    this.$gridBody.querySelectorAll('[data-download]').forEach((el) => {
      el.addEventListener('click', () => this.downloadFile(el.dataset.download));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.downloadFile(el.dataset.download); }
      });
    });

    // "삭제" 표시된 행은 체크 대상이 아니므로 전체선택 판단에서 뺌
    const selectable = rows.filter((f) => f.status !== 'removed').length;
    this.$gridSelectAll.checked = selectable > 0 && this._selected.size === selectable;
    this.$gridSelectAll.indeterminate = this._selected.size > 0 && this._selected.size < selectable;
  }

  // 이미지 미리보기가 있으면 썸네일, 없으면 파일 종류별 색 아이콘
  // PDF는 썸네일 대신 아이콘이지만, 누르면 크게 보기(PDF 뷰어)로 열림
  _fileVisual(item, thumbClass, iconClass) {
    const t = fileTypeOf(this._itemName(item));
    if (item.previewUrl && item.previewKind === 'pdf') {
      return `<span class="${iconClass} pdf-preview" data-css="--tone:${t.tone}" data-preview-id="${item.id}" role="button" tabindex="0" title="${this._h('preview')}" aria-label="${this._escape(this._itemName(item))} ${this._h('preview')}">${ICONS[t.icon]}</span>`;
    }
    if (item.previewUrl) return `<img class="${thumbClass}" src="${this._escape(item.previewUrl)}" alt="" data-preview-id="${item.id}" />`;
    return `<span class="${iconClass}" data-css="--tone:${t.tone}">${ICONS[t.icon]}</span>`;
  }

  _statusBadge(item) {
    switch (item.status) {
      case 'pending': return this._queued.has(item.id)
        ? `<span class="status-pill queued">${this._h('sQueued')}</span>`
        : `<span class="status-pill added">${this._h('sNew')}</span>`;
      case 'existing': return `<span class="status-pill existing">${this._h('sExisting')}</span>`;
      case 'uploading': return `<span class="status-pill uploading">${this._h('sUploading', { p: item.progress })}</span>`;
      case 'success': return `<span class="status-pill success">${this._h('sDone')}</span>`;
      case 'error': return `<span class="status-pill error" title="${this._escape(item.error || '')}">${this._h('sFailed')}</span>`;
      case 'removed': return `<span class="status-pill removed">${this._h('sDeleted')}</span>`;
      default: return '';
    }
  }

  _toggleSelect(id, checked) {
    if (checked) this._selected.add(id);
    else this._selected.delete(id);
    this._renderFileList();
  }

  _onGridSelectAll(e) {
    if (e.target.checked) this._files.forEach((f) => f.status !== 'removed' && this._selected.add(f.id));
    else this._selected.clear();
    this._renderFileList();
  }

  _onGridToolbarClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.disabled || this._off || (this.readonly && btn.hasAttribute('data-edit'))) return;
    const act = btn.dataset.act;
    if (act === 'add') this.$input.click();
    else if (act === 'download') this.downloadSelected();
    else if (act === 'delete-selected') this.deleteSelected();
    else if (act === 'delete-all') this.deleteAll();
    else if (act === 'move-up') this._moveSelected(-1);
    else if (act === 'move-down') this._moveSelected(1);
    else if (act === 'expand') this._toggleExpand();
  }

  _moveSelected(dir) {
    if (this._selected.size !== 1) return;
    const id = [...this._selected][0];
    const idx = this._files.findIndex((f) => f.id === id);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= this._files.length) return;
    [this._files[idx], this._files[swapIdx]] = [this._files[swapIdx], this._files[idx]];
    this._orderChanged = true;
    this._renderFileList();
    this._emit('reorder', { files: this.getFiles() });
  }

  _toggleExpand() {
    this._expanded = !this._expanded;
    this.$gridRoot.classList.toggle('expanded', this._expanded);
    const btn = this.$gridRoot.querySelector('[data-act="expand"]');
    btn.innerHTML = this._expanded ? ICONS.collapse : ICONS.expand;
    btn.dataset.tTitle = this._expanded ? 'collapse' : 'expand';
    this._applyLocale();
    this.$resizeHandle.hidden = this._expanded;
    this._applyHeight();
  }

  // ---- resizable: 아래쪽 손잡이를 끌어서 높이 조절 ----
  // 끄는 동안은 높이만 바로 바꾸고(타일/행 크기도 반응형으로 따라감), 놓을 때 height 속성에 반영 + height-change 이벤트
  _onResizeStart(e) {
    if (!this.resizable || this._expanded || e.button !== 0) return;
    e.preventDefault();
    const box = this.variant === 'grid' ? this.$gridRoot : this.$panel;
    const startH = box.getBoundingClientRect().height;
    if (!this.height) this.setAttribute('height', `${Math.round(startH)}px`);

    const startY = e.clientY;
    const min = Math.max(80, this._px('min-height') || 0); // 아예 사라지지 않게만 80px 바닥
    const max = this._px('max-height') || Infinity;
    const handle = this.$resizeHandle;
    let h = Math.round(startH);

    handle.classList.add('active');
    const prevSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const move = (ev) => {
      h = Math.round(Math.min(max, Math.max(min, startH + ev.clientY - startY)));
      this.$panel.style.height = `${h}px`;
      this.$gridRoot.style.height = `${h}px`;
      this._updateDensity();
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      handle.classList.remove('active');
      document.body.style.userSelect = prevSelect;
      this.setAttribute('height', `${h}px`);
      this._emit('height-change', { height: `${h}px` });
    };
    // 손잡이 밖으로 마우스가 나가도 계속 따라가도록 window에서 받음
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  // 손잡이 더블클릭: 처음 높이로 (처음에 height가 없었으면 내용만큼 늘어나는 상태로)
  _onResizeReset() {
    if (!this.resizable || this._expanded) return;
    if (this._initialHeight) this.setAttribute('height', this._initialHeight);
    else this.removeAttribute('height');
    this._emit('height-change', { height: this._initialHeight || null });
  }

  // ---- preview-mode="hover": 썸네일에 마우스를 올리면 위(공간 없으면 아래)에 확대 이미지 ----
  // 화면 맨 위 층에 띄움. 브라우저 기본 팝업(<dialog>) 안에서 쓰면 그 안에 붙여야 가려지지 않고 눌림
  _openLayer(node) {
    const host = document.createElement('div');
    host.setAttribute('data-fu-layer', '');
    const root = host.attachShadow({ mode: 'open' });
    applyStyle(root, LAYER_STYLE);
    root.appendChild(node);
    applyInlineCss(root);

    let parent = null;
    for (let el = this; el && !parent; el = el.getRootNode().host) parent = el.closest('dialog[open]');
    (parent || document.body).appendChild(host);
    if (host.showPopover) {
      host.popover = 'manual';
      host.showPopover();
    }
  }
  _closeLayer(node) { node.getRootNode().host?.remove(); }

  _onThumbOver(e) {
    if (this.previewMode !== 'hover') return;
    const thumb = e.target.closest('[data-preview-id]');
    if (!thumb || thumb === this._hoverThumb || thumb.tagName !== 'IMG') return; // PDF는 호버 확대 없음 (누르면 열림)
    this._hideHoverPreview();
    this._hoverThumb = thumb;

    const W = 260;
    const H = 195;
    const GAP = 8;
    const r = thumb.getBoundingClientRect();
    const top = r.top - H - GAP >= 8 ? r.top - H - GAP : Math.min(r.bottom + GAP, window.innerHeight - H - 8);
    const left = Math.min(Math.max(8, r.left + r.width / 2 - W / 2), window.innerWidth - W - 8);

    const img = document.createElement('img');
    img.setAttribute('data-fu-hover-preview', '');
    img.alt = '';
    img.src = thumb.src;
    img.style.top = `${top}px`;
    img.style.left = `${left}px`;
    this._openLayer(img);
    this._hoverPreviewEl = img;
  }

  _onThumbOut(e) {
    if (!this._hoverThumb) return;
    if (e.relatedTarget && this._hoverThumb.contains(e.relatedTarget)) return;
    if (e.target.closest('[data-preview-id]') === this._hoverThumb) this._hideHoverPreview();
  }

  _hideHoverPreview() {
    this._hoverThumb = null;
    if (this._hoverPreviewEl) {
      this._closeLayer(this._hoverPreviewEl);
      this._hoverPreviewEl = null;
    }
  }

  // ---- preview-mode="modal": 썸네일을 누르면 크게 보기 (document.body 에 붙음) ----
  // PDF 아이콘은 미리보기 방식과 상관없이 누르면 열림
  _onThumbClick(e) {
    const thumb = e.target.closest('[data-preview-id]');
    if (!thumb) return;
    if (this.previewMode === 'modal' || thumb.classList.contains('pdf-preview')) this._openLightbox(thumb.dataset.previewId);
  }

  _openLightbox(id) {
    const images = this._files.filter((f) => f.previewUrl);
    let idx = images.findIndex((f) => f.id === id);
    if (idx === -1) return;
    this._closeLightbox();
    this._lbReturn = this.shadowRoot.activeElement; // 닫으면 누르던 곳으로 포커스를 돌려줌

    const multi = images.length > 1;
    const box = document.createElement('div');
    box.setAttribute('data-fu-lightbox', '');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = `
      <button type="button" data-fu-lb-close aria-label="${this._h('close')}">${ICONS.close}</button>
      ${multi ? `
        <button type="button" data-fu-lb-nav="-1" aria-label="${this._h('prev')}">${ICONS.chevronLeft}</button>
        <button type="button" data-fu-lb-nav="1" aria-label="${this._h('next')}">${ICONS.chevronRight}</button>` : ''}
      <figure data-fu-lb-figure>
        <img data-fu-lb-img alt="" />
        <iframe data-fu-lb-pdf title="${this._h('preview')}" hidden></iframe>
        <p data-fu-lb-error hidden>${this._h('previewFailed')}</p>
        <figcaption data-fu-lb-caption><span data-fu-lb-name></span><span data-fu-lb-meta></span></figcaption>
      </figure>
    `;

    const show = () => {
      const it = images[idx];
      const img = box.querySelector('[data-fu-lb-img]');
      const pdf = box.querySelector('[data-fu-lb-pdf]');
      const isPdfItem = it.previewKind === 'pdf';
      img.hidden = isPdfItem;
      pdf.hidden = !isPdfItem;
      box.querySelector('[data-fu-lb-error]').hidden = true;
      this._dropPdf();
      pdf.removeAttribute('src');
      if (isPdfItem) {
        img.removeAttribute('src');
        this._loadPdf(it).then((src) => {
          const own = src && src !== it.previewUrl; // 새로 만든 주소면 다 쓴 뒤 정리
          if (images[idx] !== it || this._lightboxEl !== box) { if (own) URL.revokeObjectURL(src); return; } // 그 사이 닫았거나 다른 파일로 넘김
          if (own) this._pdfUrl = src;
          pdf.hidden = !src;
          box.querySelector('[data-fu-lb-error]').hidden = !!src;
          if (src) pdf.src = src;
        });
      } else img.src = it.previewUrl;
      box.querySelector('[data-fu-lb-name]').textContent = this._itemName(it);
      box.querySelector('[data-fu-lb-meta]').textContent =
        `${this._size(this._itemSize(it))}${multi ? ` · ${idx + 1} / ${images.length}` : ''}`;
    };
    const go = (d) => { idx = (idx + d + images.length) % images.length; show(); };

    box.addEventListener('click', (ev) => {
      const nav = ev.target.closest('[data-fu-lb-nav]');
      if (nav) go(Number(nav.dataset.fuLbNav));
      else if (ev.target.closest('[data-fu-lb-close]') || ev.target === box) this._closeLightbox();
    });
    this._lbKeydown = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); this._closeLightbox(); } // preventDefault: 바깥 <dialog> 까지 닫히지 않게
      else if (multi && ev.key === 'ArrowLeft') go(-1);
      else if (multi && ev.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', this._lbKeydown);

    this._lightboxEl = box;
    show();
    this._openLayer(box);
    box.querySelector('[data-fu-lb-close]').focus();
  }

  // 이름만 .pdf 이고 내용은 HTML 인 파일을 그대로 열면 그 안의 스크립트가 우리 화면 권한으로 실행됨.
  // 내용을 받아 진짜 PDF 인지 보고, 항상 PDF 로만 열리게 형식을 고정함
  async _loadPdf(item) {
    try {
      let blob = item.file;
      if (!blob) {
        const res = await fetch(item.previewUrl, { headers: this._headersFor(item.previewUrl) });
        if (!res.ok) return null;
        blob = await res.blob();
      }
      const head = await blob.slice(0, 1024).text();
      if (!head.includes('%PDF-')) return null;
      return URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    } catch (_) {
      // 외부 저장소가 읽기를 허용하지 않은 경우(CORS). 다른 사이트의 화면은 우리 화면을 건드릴 수 없으므로 그대로 열어도 됨
      const { protocol, origin } = new URL(item.previewUrl, document.baseURI);
      return /^https?:$/.test(protocol) && origin !== window.location.origin ? item.previewUrl : null;
    }
  }
  _dropPdf() {
    if (this._pdfUrl) URL.revokeObjectURL(this._pdfUrl);
    this._pdfUrl = null;
  }

  _closeLightbox() {
    this._dropPdf();
    if (this._lbKeydown) {
      document.removeEventListener('keydown', this._lbKeydown);
      this._lbKeydown = null;
    }
    if (this._lightboxEl) {
      this._closeLayer(this._lightboxEl);
      this._lightboxEl = null;
      this._lbReturn?.focus();
    }
  }

  // ---- 업로드 진행률 모달 (document.body 에 직접 붙여 어디서든 맨 위에 뜸) ----
  // onCancel: "업로드 취소" 버튼을 눌렀을 때 (uploadAll 은 여러 컴포넌트를 한꺼번에 멈추도록 넘김)
  _showProgressModal(total, title = this.progressModalText, onCancel = () => this.cancelAll()) {
    this._hideProgressModal();
    // 모달은 document.body에 붙어서 섀도 DOM의 --fu-accent가 안 이어지므로 실제 강조색을 읽어 인라인으로 입힘
    const accent = getComputedStyle(this).getPropertyValue('--fu-accent').trim() || '#3182f6';

    const backdrop = document.createElement('div');
    backdrop.setAttribute('data-fu-modal-backdrop', '');
    backdrop.innerHTML = `
      <div data-fu-modal-card>
        <div data-fu-modal-title>${this._escape(title)}</div>
        <div data-fu-modal-sub>${this._escape(this._t('pleaseWait'))}</div>
        <div data-fu-modal-row>
          <span data-fu-modal-pct data-css="color:${accent}">0%</span>
          <span data-fu-modal-count>${this._h('progress', { done: 0, total })}</span>
        </div>
        <div data-fu-modal-track><div data-fu-modal-fill data-css="width:0%;background:${accent}"></div></div>
        <button type="button" data-fu-modal-cancel>${this._h('cancelUpload')}</button>
      </div>
    `;
    const cancelBtn = backdrop.querySelector('[data-fu-modal-cancel]');
    cancelBtn.addEventListener('click', () => {
      cancelBtn.disabled = true;
      cancelBtn.textContent = this._t('canceling');
      onCancel();
    });
    this._openLayer(backdrop);
    this._modalEl = backdrop;
  }

  _updateProgressModal(done, total, pct) {
    if (!this._modalEl) return;
    this._modalEl.querySelector('[data-fu-modal-fill]').style.width = `${pct}%`;
    this._modalEl.querySelector('[data-fu-modal-pct]').textContent = `${pct}%`;
    this._modalEl.querySelector('[data-fu-modal-count]').textContent = this._t('progress', { done, total });
  }

  _hideProgressModal() {
    if (this._modalEl) {
      this._closeLayer(this._modalEl);
      this._modalEl = null;
    }
  }


  _escape(str) { return escapeHtml(str); }

  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
}

// 속성과 이름이 같은 프로퍼티. React 19·Vue 는 속성 대신 el.accept = '...' 처럼 프로퍼티로 넣으므로 속성에 써 줌
const BOOL_PROPS = {
  multiple: 'multiple', preview: 'preview', autoUpload: 'auto-upload', progressModal: 'progress-modal',
  resizable: 'resizable', noDuplicate: 'no-duplicate', describe: 'describe', readonly: 'readonly',
};
const VALUE_PROPS = {
  accept: 'accept', maxSize: 'max-size', maxFiles: 'max-files', mode: 'mode', variant: 'variant', label: 'label',
  maxTotalSize: 'max-total-size', progressModalText: 'progress-modal-text', height: 'height', previewMode: 'preview-mode',
  locale: 'locale', categoryLabel: 'category-label', describeLabel: 'describe-label', maxConcurrent: 'max-concurrent', uploadTimeout: 'upload-timeout', responseTimeout: 'response-timeout',
};
// 다시 그린 뒤 포커스를 되돌릴 요소들
const FOCUS_ATTRS = ['data-row-check', 'data-desc', 'data-cat', 'data-undo', 'data-remove', 'data-retry', 'data-cancel', 'data-download', 'data-preview-id'];
const PRESET_PROPS = [
  ...Object.keys(BOOL_PROPS), ...Object.keys(VALUE_PROPS),
  'editable', 'categories', 'groupId', 'headers', 'uploader', 'downloader', 'presignRequestBuilder', 'responseIdMapper',
];
const addSetter = (prop, set) => {
  const { get } = Object.getOwnPropertyDescriptor(FileUploadElement.prototype, prop);
  Object.defineProperty(FileUploadElement.prototype, prop, { get, set, configurable: true });
};
Object.entries(BOOL_PROPS).forEach(([prop, attr]) => addSetter(prop, function set(v) {
  this.toggleAttribute(attr, v === '' || (!!v && v !== 'false'));
}));
Object.entries(VALUE_PROPS).forEach(([prop, attr]) => addSetter(prop, function set(v) {
  if (v === null || v === undefined || v === '') this.removeAttribute(attr);
  else this.setAttribute(attr, v);
}));
addSetter('editable', function set(v) {
  if (v === false || v === 'false') this.setAttribute('editable', 'false');
  else this.removeAttribute('editable');
});

/**
 * 화면 전체의 기본 언어. 바꾸면 떠 있는 컴포넌트도 바로 바뀜 (locale 속성이 있는 것은 제외)
 *   FileUploadElement.locale = 'en';   // 'ko'(기본) | 'en' | 'ja' | 'zh' | 'auto'(화면의 lang 속성)
 */
let defaultLocale = 'ko';
Object.defineProperty(FileUploadElement, 'locale', {
  get: () => defaultLocale,
  set: (v) => {
    defaultLocale = v || 'ko';
    INSTANCES.forEach((el) => el._refreshLocale());
  },
});
/**
 * 언어 추가 또는 문구 바꾸기. 일부만 넣어도 되고, 빠진 문구는 기존 것(새 언어는 영어)을 씀
 *   FileUploadElement.addLocale('vi', { attach: 'Đính kèm', ... });
 *   FileUploadElement.addLocale('ko', { attach: '파일 선택' });
 */
FileUploadElement.addLocale = (code, messages) => {
  const key = String(code).toLowerCase().replace(/_/g, '-');
  MESSAGES[key] = { ...MESSAGES[key], ...messages };
  INSTANCES.forEach((el) => el._refreshLocale());
};
FileUploadElement.getMessages = (code) => ({ ...MESSAGES.en, ...MESSAGES[String(code).toLowerCase()] });

// 안내 문구 만들 때 쓰라고 바깥에도 공개: FileUploadElement.formatBytes(52428800) → "50MB"
FileUploadElement.formatBytes = formatBytes;

/**
 * 한 화면에 <file-upload>가 여러 개일 때: 한꺼번에 업로드하고 진행률 팝업은 하나로 합쳐서 보여줌.
 *   await FileUploadElement.uploadAll([contractEl, evidenceEl], { text: '첨부파일을 저장하고 있습니다' });
 * options.text   팝업 제목 (기본: 첫 번째 요소의 progress-modal-text)
 * options.modal  false면 팝업 없이 올리기만
 */
FileUploadElement.uploadAll = async function uploadAll(elements, options = {}) {
  const list = (elements || []).filter(Boolean);
  const count = list.reduce((n, el) => n + el._files.filter((f) => (f.status === 'pending' || f.status === 'error') && !el._queued.has(f.id)).length, 0);
  if (count === 0) return;

  const host = list[0];
  const showModal = options.modal ?? true;
  const progress = new Map(list.map((el) => [el, { loaded: 0, total: 0, done: 0 }]));
  const report = () => {
    if (!showModal) return;
    const sum = [...progress.values()].reduce((a, p) => ({ loaded: a.loaded + p.loaded, total: a.total + p.total, done: a.done + p.done }), { loaded: 0, total: 0, done: 0 });
    host._updateProgressModal(sum.done, count, sum.total ? Math.min(100, Math.round((sum.loaded / sum.total) * 100)) : 0);
  };

  if (showModal) host._showProgressModal(count, options.text || host.progressModalText, () => list.forEach((el) => el.cancelAll()));
  try {
    await Promise.all(list.map((el) => el.upload({
      modal: false,
      onProgress: (loaded, total, done) => { progress.set(el, { loaded, total, done }); report(); },
    })));
  } finally {
    if (showModal) host._hideProgressModal();
  }
};

/**
 * 여러 개를 한 번에 검증. errors 각 항목에 어느 컴포넌트인지(element, label)가 붙음.
 *   const v = FileUploadElement.validateAll([contractEl, evidenceEl]);
 *   if (!v.valid) alert(v.message);
 */
FileUploadElement.validateAll = function validateAll(elements, options = {}) {
  const errors = (elements || []).filter(Boolean).flatMap((el) => el.validate(options).errors.map((e) => ({ ...e, element: el, label: el.label })));
  return { valid: errors.length === 0, message: errors[0]?.message || '', errors };
};

if (typeof customElements !== 'undefined' && !customElements.get('file-upload')) {
  customElements.define('file-upload', FileUploadElement);
}
