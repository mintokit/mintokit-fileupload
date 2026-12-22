import { useEffect, useRef, useState } from 'react';
import { FileUpload } from '@mintokit/file-upload/react';

/**
 * 게시글 수정 화면 — React + 그리드형.
 * board: { id, title, atchFileId, files: [{ id, name, size, url? }] }  (게시글 조회 API 응답)
 */
export default function BoardEditPage({ board }) {
  const attachRef = useRef(null);
  const [title, setTitle] = useState(board.title);
  const [groupId, setGroupId] = useState(board.atchFileId); // 새 글이면 null → 첫 업로드 때 서버가 발급
  const [height, setHeight] = useState(() => localStorage.getItem('attach-height') || '320px');
  const [saving, setSaving] = useState(false);

  // 화면 진입 시 기존 첨부파일 표시
  useEffect(() => {
    attachRef.current.loadExisting(board.files);
  }, [board.files]);

  const save = async () => {
    const before = attachRef.current.validate(); // 필수·개수·용량 검사
    if (!before.valid) return alert(before.message);

    setSaving(true);
    try {
      const { groupId: fileGrpId } = await attachRef.current.upload(); // 신규 파일만 전송. 새 글이면 발급된 그룹아이디를 돌려줌

      const after = attachRef.current.validate({ uploaded: true }); // 실패·미업로드 파일 검사
      if (!after.valid) return alert(after.message);

      const res = await fetch('/api/board/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: board.id,
          title,
          atchFileId: fileGrpId,
          deleteFileIds: attachRef.current.getRemovedExisting().map((f) => f.serverId),
        }),
      });
      if (res.ok) attachRef.current.clearRemovedExisting();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} />

      <FileUpload
        ref={attachRef}
        variant="grid"
        label="첨부파일"
        name="file"
        multiple
        required
        preview
        previewMode="modal"
        groupId={groupId}
        onGroupIdChange={setGroupId}
        mode="multipart"
        action="/api/files"
        // S3 같은 presigned 방식이면: mode="presigned" presignEndpoint="/api/files/presign"
        headers={{ Authorization: `Bearer ${localStorage.getItem('token')}` }}
        responseIdMapper={(res) => ({ serverId: res.fileSn, groupId: res.atchFileId })}
        exclude=".exe,.bat,.cmd,.sh,.msi"
        maxSize={10 * 1024 * 1024}
        maxTotalSize={50 * 1024 * 1024}
        maxFiles={10}
        height={height}
        resizable
        onHeightChange={(h) => {
          setHeight(h);
          localStorage.setItem('attach-height', h || '');
        }}
        progressModal
        progressModalText="첨부파일을 저장하고 있습니다"
        onValidateError={(e) => console.warn(e.file.name, e.reason)}
        onRemoveExisting={(e) => console.log('삭제 표시', e.serverId)}
      />

      <button onClick={save} disabled={saving}>저장</button>
    </div>
  );
}
