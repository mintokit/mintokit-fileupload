'use client';

import { createElement, useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import './file-upload.js';

// 값을 넣었다가 빼면(예: 로그아웃해서 headers 를 비움) 컴포넌트에서도 지움. 한 번도 안 준 값은 건드리지 않음
const PROP_KEYS = ['headers', 'uploader', 'presignRequestBuilder', 'responseIdMapper', 'downloader'];
function applyProps(el, props, given) {
  PROP_KEYS.forEach((key) => {
    if (props[key]) { el[key] = props[key]; given.add(key); }
    else if (given.delete(key)) el[key] = key === 'headers' ? {} : null;
  });
}

/**
 * <file-upload> 웹 컴포넌트의 React 래퍼.
 *
 * 커스텀 엘리먼트를 React에서 직접 써도 동작하지만,
 * - boolean/함수 prop을 속성(attribute)이 아니라 프로퍼티로 넘겨야 하는 문제
 * - 커스텀 이벤트(upload-progress 등)를 onXxx 콜백 형태로 받고 싶은 요구
 * 를 해결하기 위해 이 래퍼를 통해 쓰는 걸 권장합니다.
 *
 * 사용 예:
 *   <FileUpload
 *     name="attachments"
 *     multiple
 *     accept=".jpg,.png,.pdf"
 *     maxSize={5 * 1024 * 1024}
 *     maxFiles={5}
 *     preview
 *     mode="multipart"
 *     action="/api/upload"
 *     autoUpload
 *     onFilesChange={(files) => console.log(files)}
 *     onProgress={(e) => console.log(e.percent)}
 *     onSuccess={(e) => console.log(e.response)}
 *     onError={(e) => console.error(e.error)}
 *     onComplete={(results) => console.log(results)}
 *   />
 *
 * ref로 명령형 메서드 호출:
 *   const ref = useRef();
 *   ref.current.upload();
 *   ref.current.clear();
 *   ref.current.getFiles();
 *
 * 그룹아이디를 화면 변수로 받기 (새 글이면 null 로 시작 → 저장할 때 서버가 발급한 값이 들어옴):
 *   const [fileGrpId, setFileGrpId] = useState(null);
 *   <FileUpload ref={ref} groupId={fileGrpId} onGroupIdChange={setFileGrpId} ... />
 *   const { groupId } = await ref.current.upload(); // 저장 함수 안에서는 이 값을 쓸 것 (state 는 다음 렌더에 바뀜)
 */
export const FileUpload = forwardRef(function FileUpload(
  {
    name,
    multiple,
    accept,
    exclude, // 막을 확장자/마임 콤마 목록. 예: ".exe,.bat"
    maxSize,
    maxFiles,
    preview,
    previewMode, // "hover"(기본) | "modal"
    mode,
    action,
    method,
    presignEndpoint,
    autoUpload,
    disabled,
    editable = true, // false면 수정불가: 첨부·삭제 숨김, 보기·다운로드만 (readonly 와 같음)
    readonly,
    // 그리드형 관련
    variant, // "cards"(기본) | "grid"
    label,
    height,
    resizable, // 아래쪽 손잡이를 끌어 높이 조절
    minHeight,
    maxHeight,
    maxTotalSize,
    required, // validate()에서 최소 1개 필수 + 그리드 제목에 * 표시
    minFiles, // validate()의 최소 개수
    groupId,
    progressModal,
    progressModalText,
    // 문서종류 · 설명
    categories, // "계약서,견적서" | "A:계약서,B:견적서" | [{ code: 'A', name: '계약서' }]
    categoryKeys, // 코드 목록의 키 이름이 code/name 이 아닐 때. 예: "cd,cdNm"
    categoryRequired,
    describe, // 파일별 설명 입력칸 (그리드형)
    categoryLabel, // 열 제목 (기본 "문서종류")
    describeLabel, // 열 제목 (기본 "설명")
    locale, // "ko"(기본) | "en" | "ja" | "zh" | "auto"
    fieldGroupId, // 서버 필드 이름 (기본 groupId)
    fieldCategory, // 서버 필드 이름 (기본 category)
    fieldDescription, // 서버 필드 이름 (기본 description)
    uploadTimeout, // 보내는 중에 N초 동안 진행 없으면 실패
    responseTimeout, // 다 보낸 뒤 서버 응답을 N초까지 기다림
    maxConcurrent, // 동시에 올리는 파일 수 (기본 3)
    noDuplicate, // 같은 파일(이름+용량) 두 번 넣기 막기
    fieldSortOrder, // 업로드 때 보내는 순서 필드 이름 (기본 sortOrder)
    formOrderName, // <form> 전송 시 순서(파일 ID 콤마) 필드명
    formName, // <form> 전송 시 그룹아이디 필드명
    formDeleteName, // <form> 전송 시 삭제 파일 ID 필드명
    // 다운로드
    downloadUrl, // 예: "/api/files/{id}/download"
    downloadZipUrl, // 예: "/api/files/zip" (?ids=1,2 가 붙음)
    downloader, // (fileItem) => Promise — 직접 처리할 때
    headers,
    uploader,
    presignRequestBuilder,
    responseIdMapper, // (response) => ({ serverId, groupId }) — 서버 응답 필드명이 다를 때
    style,
    className,
    onFilesChange,
    onValidateError,
    onUploadStart,
    onProgress,
    onSuccess,
    onError,
    onComplete,
    onGroupIdChange,
    onRemoveExisting,
    onRestoreExisting,
    onReorder,
    onHeightChange,
    onDownload, // (event) — event.detail, event.preventDefault()로 기본 다운로드 막기
    onDownloadError,
    onMetaChange, // 문서종류·설명 변경
    onAuthError, // 401/403 → 재로그인 안내
    onCancel, // 업로드 취소
  },
  ref,
) {
  const elRef = useRef(null);
  const givenRef = useRef(null); // 지금까지 프로퍼티로 넘긴 것

  // 명령형 메서드를 그대로 노출
  useImperativeHandle(ref, () => ({
    upload: (options) => elRef.current?.upload(options),
    clear: (options) => elRef.current?.clear(options),
    markSaved: () => elRef.current?.markSaved(),
    addFiles: (files) => elRef.current?.addFiles(files),
    removeFile: (id) => elRef.current?.removeFile(id),
    restoreFile: (id) => elRef.current?.restoreFile(id),
    deleteSelected: () => elRef.current?.deleteSelected(),
    deleteAll: () => elRef.current?.deleteAll(),
    loadExisting: (items) => elRef.current?.loadExisting(items),
    getFiles: () => elRef.current?.getFiles() ?? [],
    getRemovedExisting: () => elRef.current?.getRemovedExisting() ?? [],
    clearRemovedExisting: () => elRef.current?.clearRemovedExisting(),
    getGroupId: () => elRef.current?.groupId ?? null,
    downloadFile: (id) => elRef.current?.downloadFile(id),
    downloadSelected: () => elRef.current?.downloadSelected(),
    getDownloadUrl: (id) => elRef.current?.getDownloadUrl(id) ?? null,
    retryFile: (id) => elRef.current?.retryFile(id),
    setFileMeta: (id, meta) => elRef.current?.setFileMeta(id, meta),
    getChangedMeta: () => elRef.current?.getChangedMeta() ?? [],
    clearChangedMeta: () => elRef.current?.clearChangedMeta(),
    cancelUpload: (id) => elRef.current?.cancelUpload(id),
    cancelAll: () => elRef.current?.cancelAll(),
    getOrder: () => elRef.current?.getOrder() ?? [],
    isOrderChanged: () => elRef.current?.isOrderChanged ?? false,
    clearOrderChanged: () => elRef.current?.clearOrderChanged(),
    // 집계·검증 (삭제 표시 제외 기준)
    getTotalSize: () => elRef.current?.totalSize ?? 0,
    getTotalRowSize: () => elRef.current?.totalRowSize ?? 0,
    getSummary: () => elRef.current?.getSummary(),
    validate: (options) => elRef.current?.validate(options),
    get element() {
      return elRef.current;
    },
  }));

  // 함수/객체/groupId처럼 attribute로 못 넘기거나 매번 바뀌는 값은 프로퍼티로 직접 설정.
  // className도 React 버전별 커스텀 엘리먼트 class 처리 차이를 피하려고 여기서 직접 지정.
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    givenRef.current ??= new Set();
    applyProps(el, { headers, uploader, presignRequestBuilder, responseIdMapper, downloader }, givenRef.current);
    if (className !== undefined) el.className = className;
  }, [headers, uploader, presignRequestBuilder, responseIdMapper, downloader, className]);

  // 그룹아이디는 prop 이 바뀔 때만 넘김. 다른 prop 때문에 다시 넘기면 방금 발급된 값을 예전 값으로 덮어씀
  useEffect(() => {
    const el = elRef.current;
    if (el && groupId !== undefined && el.groupId !== groupId) el.groupId = groupId;
  }, [groupId]);

  // 커스텀 이벤트 → React 콜백 prop 연결
  useEffect(() => {
    const el = elRef.current;
    if (!el) return undefined;

    const handlers = [
      ['files-change', (e) => onFilesChange?.(e.detail.files)],
      ['validate-error', (e) => onValidateError?.(e.detail)],
      ['upload-start', (e) => onUploadStart?.(e.detail)],
      ['upload-progress', (e) => onProgress?.(e.detail)],
      ['upload-success', (e) => onSuccess?.(e.detail)],
      ['upload-error', (e) => onError?.(e.detail)],
      ['upload-complete', (e) => onComplete?.(e.detail.results)],
      ['group-id-change', (e) => onGroupIdChange?.(e.detail.groupId)],
      ['remove-existing', (e) => onRemoveExisting?.(e.detail)],
      ['restore-existing', (e) => onRestoreExisting?.(e.detail)],
      ['reorder', (e) => onReorder?.(e.detail.files)],
      ['height-change', (e) => onHeightChange?.(e.detail.height)],
      ['file-download', (e) => onDownload?.(e)],
      ['download-error', (e) => onDownloadError?.(e.detail)],
      ['file-meta-change', (e) => onMetaChange?.(e.detail)],
      ['auth-error', (e) => onAuthError?.(e.detail)],
      ['upload-cancel', (e) => onCancel?.(e.detail)],
    ];

    handlers.forEach(([evt, fn]) => el.addEventListener(evt, fn));
    return () => handlers.forEach(([evt, fn]) => el.removeEventListener(evt, fn));
  }, [
    onFilesChange, onValidateError, onUploadStart, onProgress, onSuccess, onError,
    onComplete, onGroupIdChange, onRemoveExisting, onRestoreExisting, onReorder, onHeightChange,
    onDownload, onDownloadError, onMetaChange, onAuthError, onCancel,
  ]);

  return createElement('file-upload', {
    ref: elRef,
    style: style,
    name: name,
    multiple: multiple ? '' : undefined,
    accept: accept,
    exclude: exclude,
    'max-size': maxSize,
    'max-files': maxFiles,
    preview: preview ? '' : undefined,
    'preview-mode': previewMode,
    mode: mode,
    action: action,
    method: method,
    'presign-endpoint': presignEndpoint,
    'auto-upload': autoUpload ? '' : undefined,
    disabled: disabled ? '' : undefined,
    readonly: readonly || editable === false ? '' : undefined,
    variant: variant,
    label: label,
    height: height,
    resizable: resizable ? '' : undefined,
    'min-height': minHeight,
    'max-height': maxHeight,
    'max-total-size': maxTotalSize,
    required: required ? '' : undefined,
    'min-files': minFiles,
    'progress-modal': progressModal ? '' : undefined,
    'progress-modal-text': progressModalText,
    'download-url': downloadUrl,
    'download-zip-url': downloadZipUrl,
    categories: Array.isArray(categories) ? JSON.stringify(categories) : categories,
    'category-keys': categoryKeys,
    'category-required': categoryRequired ? '' : undefined,
    describe: describe ? '' : undefined,
    'category-label': categoryLabel,
    'describe-label': describeLabel,
    locale: locale,
    'field-group-id': fieldGroupId,
    'field-category': fieldCategory,
    'field-description': fieldDescription,
    'upload-timeout': uploadTimeout,
    'response-timeout': responseTimeout,
    'max-concurrent': maxConcurrent,
    'no-duplicate': noDuplicate ? '' : undefined,
    'field-sort-order': fieldSortOrder,
    'form-order-name': formOrderName,
    'form-name': formName,
    'form-delete-name': formDeleteName,
  });
});

export default FileUpload;

// 언어 설정·여러 개 한꺼번에 올리기 등에 쓰라고 함께 내보냄
export { FileUploadElement } from './file-upload.js';
