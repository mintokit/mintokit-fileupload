<%@ page contentType="text/html; charset=UTF-8" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%--
  게시글 수정 화면 JSP 예제.
  JSP는 HTML을 내려주는 것뿐이라 스크립트 한 줄 + <file-upload> 태그로 끝납니다.

  ⚠ JSP에서는 JS 템플릿 문자열의 ${...} 가 EL로 먼저 해석되므로 아래 스크립트에서는 쓰지 않았습니다.
    (꼭 써야 하면 \${...} 로 이스케이프)

  ───────── 컨트롤러가 모델에 넣어줄 값 ─────────
    board.atchFileId     기존 그룹아이디 (새 글이면 null)
    existingFilesJson    기존 첨부 목록 JSON. 예: [{"id":"FILE_01","name":"견적서.pdf","size":203000}]
                         (Jackson ObjectMapper.writeValueAsString(list) 결과)

  ───────── Spring 쪽 예시 ─────────
    // 1) 파일 업로드 — <file-upload>가 파일 1개당 1번 호출. groupId 가 없으면 새로 발급해 돌려줌
    @PostMapping("/api/files")
    public Map<String, Object> upload(@RequestParam("file") MultipartFile file,
                                      @RequestParam(value = "groupId", required = false) String groupId) {
        // ★ 화면의 exclude/accept 는 우회 가능 → 서버에서 확장자·용량 반드시 다시 검사
        String atchFileId = (groupId == null || groupId.isBlank()) ? fileService.newGroupId() : groupId;
        String fileSn = fileService.save(atchFileId, file);
        return Map.of("fileSn", fileSn, "atchFileId", atchFileId);
    }

    // 2) 게시글 저장 — 그룹아이디 + 삭제할 파일아이디 목록이 함께 옴
    @PostMapping("/api/board/save")
    public ResponseEntity<?> save(@RequestBody BoardSaveRequest req) {
        boardService.save(req.getTitle(), req.getAtchFileId());
        fileService.delete(req.getAtchFileId(), req.getDeleteFileIds()); // "삭제" 표시된 기존 파일
        return ResponseEntity.ok().build();
    }
--%>
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <title>게시글 수정</title>
  <%-- Spring Security CSRF 를 쓰는 경우 --%>
  <meta name="_csrf" content="${_csrf.token}" />
  <meta name="_csrf_header" content="${_csrf.headerName}" />
  <script type="module" src="${pageContext.request.contextPath}/resources/js/file-upload.js"></script>
</head>
<body>
  <form id="boardForm">
    <input name="title" value="<c:out value='${board.title}'/>" />

    <file-upload
      id="attach"
      variant="grid"
      label="첨부파일"
      name="file"
      multiple
      required
      preview
      preview-mode="modal"
      group-id="<c:out value='${board.atchFileId}'/>"
      mode="multipart"
      action="${pageContext.request.contextPath}/api/files"
      exclude=".exe,.bat,.cmd,.sh,.msi,.jsp"
      max-size="10485760"
      max-total-size="52428800"
      max-files="10"
      height="320px"
      resizable
      progress-modal
      progress-modal-text="첨부파일을 저장하고 있습니다"
      data-existing="<c:out value='${existingFilesJson}'/>"
    ></file-upload>

    <button type="submit">저장</button>
  </form>

  <script type="module">
    const ctx = '${pageContext.request.contextPath}';
    const el = document.getElementById('attach');

    // CSRF 토큰을 업로드 요청 헤더에 자동으로 붙임
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]').content;
    const csrfToken = document.querySelector('meta[name="_csrf"]').content;
    el.headers = { [csrfHeader]: csrfToken };

    // 서버 응답 { fileSn, atchFileId } → 컴포넌트가 쓰는 { serverId, groupId } 로 매핑
    el.responseIdMapper = (res) => ({ serverId: res.fileSn, groupId: res.atchFileId });

    // 1) 기존 첨부파일 표시 (data-existing 은 c:out 으로 HTML 이스케이프되어 안전하게 들어옴)
    el.loadExisting(JSON.parse(el.dataset.existing || '[]'));

    // 2) 저장: 새 파일 업로드 → 게시글 저장
    document.getElementById('boardForm').addEventListener('submit', async (e) => {
      e.preventDefault();

      const before = el.validate(); // 필수·개수·용량 검사
      if (!before.valid) return alert(before.message);

      await el.upload(); // 진행률 팝업 자동

      const after = el.validate({ uploaded: true }); // 실패·미업로드 파일 검사
      if (!after.valid) return alert(after.message);

      const res = await fetch(ctx + '/api/board/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [csrfHeader]: csrfToken },
        body: JSON.stringify({
          title: e.target.title.value,
          atchFileId: el.groupId,
          deleteFileIds: el.getRemovedExisting().map((f) => f.serverId),
        }),
      });
      if (res.ok) {
        el.clearRemovedExisting();
        alert('저장되었습니다.');
      }
    });
  </script>
</body>
</html>
