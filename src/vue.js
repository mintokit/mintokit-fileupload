/**
 * <file-upload> 웹 컴포넌트의 Vue 3 래퍼. 별도 설정 없이 바로 씁니다.
 *
 * 사용 예:
 *   <FileUpload
 *     ref="attach"
 *     v-model:group-id="fileGrpId"
 *     variant="grid"
 *     multiple
 *     accept=".jpg,.png,.pdf"
 *     :max-size="5 * 1024 * 1024"
 *     action="/api/files"
 *   />
 *
 *   const fileGrpId = ref(null);          // 새 글이면 null
 *   await attach.value.upload();          // 저장 버튼에서 호출 → 서버가 발급한 값이 fileGrpId 에 들어옴
 *   saveBoard({ title, fileGrpId: fileGrpId.value });
 *
 * <template> 대신 h() 로 그립니다. 템플릿에 <file-upload> 를 쓰면 Vue 가 이름이 같은
 * 이 컴포넌트(FileUpload)로 착각해 자기 자신을 끝없이 부르기 때문입니다.
 */
import { h, ref, onMounted, watch } from 'vue';
import './file-upload.js';

// 값을 넣었다가 빼면(예: 로그아웃해서 headers 를 비움) 컴포넌트에서도 지움. 한 번도 안 준 값은 건드리지 않음
const PROP_KEYS = ['headers', 'uploader', 'presignRequestBuilder', 'responseIdMapper', 'downloader'];
function applyProps(el, props, given) {
  PROP_KEYS.forEach((key) => {
    if (props[key]) { el[key] = props[key]; given.add(key); }
    else if (given.delete(key)) el[key] = key === 'headers' ? {} : null;
  });
}

export const FileUpload = {
  name: 'FileUpload',
  props: {
    name: { type: String, default: 'file' },
    multiple: { type: Boolean, default: false },
    accept: { type: String, default: '' },
    exclude: { type: String, default: null }, // 막을 확장자/마임 콤마 목록. 예: '.exe,.bat'
    maxSize: { type: Number, default: null },
    maxFiles: { type: Number, default: null },
    preview: { type: Boolean, default: false },
    previewMode: { type: String, default: null }, // 'hover'(기본) | 'modal'
    mode: { type: String, default: null }, // 'multipart' | 'presigned' | 'manual'
    action: { type: String, default: null },
    method: { type: String, default: null },
    presignEndpoint: { type: String, default: null },
    autoUpload: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    editable: { type: Boolean, default: true }, // false면 수정불가: 첨부·삭제 숨김, 보기·다운로드만 (:editable="false")
    readonly: { type: Boolean, default: false }, // editable=false 와 같음
    // 그리드형 관련
    variant: { type: String, default: null }, // 'cards'(기본) | 'grid'
    label: { type: String, default: null },
    height: { type: String, default: null },
    resizable: { type: Boolean, default: false }, // 아래쪽 손잡이를 끌어 높이 조절
    minHeight: { type: String, default: null },
    maxHeight: { type: String, default: null },
    maxTotalSize: { type: Number, default: null },
    required: { type: Boolean, default: false }, // validate()에서 최소 1개 필수 + 그리드 제목에 * 표시
    minFiles: { type: Number, default: null }, // validate()의 최소 개수
    groupId: { type: [String, Number], default: null }, // 기존 그룹아이디(atchFileId 등)
    progressModal: { type: Boolean, default: false },
    progressModalText: { type: String, default: null },
    // 문서종류 · 설명 · 기타
    categories: { type: [String, Array], default: null }, // '계약서,견적서' | 'A:계약서,B:견적서' | [{ code: 'A', name: '계약서' }]
    categoryKeys: { type: String, default: null }, // 코드 목록의 키 이름이 code/name 이 아닐 때. 예: 'cd,cdNm'
    categoryRequired: { type: Boolean, default: false },
    describe: { type: Boolean, default: false }, // 파일별 설명 입력칸 (그리드형)
    categoryLabel: { type: String, default: null }, // 열 제목 (기본 '문서종류')
    describeLabel: { type: String, default: null }, // 열 제목 (기본 '설명')
    locale: { type: String, default: null }, // 'ko'(기본) | 'en' | 'ja' | 'zh' | 'auto'
    fieldGroupId: { type: String, default: null }, // 서버 필드 이름 (기본 groupId)
    fieldCategory: { type: String, default: null }, // 서버 필드 이름 (기본 category)
    fieldDescription: { type: String, default: null }, // 서버 필드 이름 (기본 description)
    uploadTimeout: { type: Number, default: null }, // 보내는 중에 N초 동안 진행 없으면 실패
    responseTimeout: { type: Number, default: null }, // 다 보낸 뒤 서버 응답을 N초까지 기다림
    maxConcurrent: { type: Number, default: null }, // 동시에 올리는 파일 수 (기본 3)
    noDuplicate: { type: Boolean, default: false }, // 같은 파일(이름+용량) 두 번 넣기 막기
    fieldSortOrder: { type: String, default: null }, // 업로드 때 보내는 순서 필드 이름 (기본 sortOrder)
    formOrderName: { type: String, default: null }, // <form> 전송 시 순서 필드명
    formName: { type: String, default: null }, // <form> 전송 시 그룹아이디 필드명
    formDeleteName: { type: String, default: null }, // <form> 전송 시 삭제 파일 ID 필드명
    // 다운로드
    downloadUrl: { type: String, default: null }, // 예: '/api/files/{id}/download'
    downloadZipUrl: { type: String, default: null }, // 예: '/api/files/zip' (?ids=1,2 가 붙음)
    downloader: { type: Function, default: null }, // (fileItem) => Promise — 직접 처리할 때
    headers: { type: Object, default: null },
    uploader: { type: Function, default: null }, // (fileItem, onProgress) => Promise
    presignRequestBuilder: { type: Function, default: null },
    responseIdMapper: { type: Function, default: null }, // (response) => ({ serverId, groupId })
  },
  emits: [
    'files-change',
    'validate-error',
    'upload-start',
    'upload-progress',
    'upload-success',
    'upload-error',
    'upload-complete',
    'group-id-change',
    'update:groupId', // v-model:group-id
    'remove-existing',
    'restore-existing',
    'reorder',
    'height-change',
    'file-download', // 원본 이벤트 그대로 — $event.detail, $event.preventDefault()로 기본 다운로드 막기
    'download-error',
    'file-meta-change',
    'auth-error',
    'upload-cancel',
  ],
  setup(props, { emit, expose }) {
    const elRef = ref(null);

    const given = new Set(); // 지금까지 프로퍼티로 넘긴 것
    const syncProps = () => { if (elRef.value) applyProps(elRef.value, props, given); };
    // 그룹아이디는 prop 이 바뀔 때만 넘김. 다른 prop 때문에 다시 넘기면 방금 발급된 값을 예전 값으로 덮어씀
    const syncGroupId = () => {
      const el = elRef.value;
      if (el && el.groupId !== props.groupId) el.groupId = props.groupId;
    };

    onMounted(() => { syncProps(); syncGroupId(); });
    watch(() => props.groupId, syncGroupId);
    watch(() => [
      props.headers, props.uploader, props.presignRequestBuilder, props.responseIdMapper, props.downloader,
    ], syncProps);

    // 템플릿/부모에서 쓸 수 있는 명령형 메서드 노출
    expose({
      upload: (options) => elRef.value?.upload(options),
      clear: (options) => elRef.value?.clear(options),
      markSaved: () => elRef.value?.markSaved(),
      addFiles: (files) => elRef.value?.addFiles(files),
      removeFile: (id) => elRef.value?.removeFile(id),
      restoreFile: (id) => elRef.value?.restoreFile(id),
      deleteSelected: () => elRef.value?.deleteSelected(),
      deleteAll: () => elRef.value?.deleteAll(),
      loadExisting: (items) => elRef.value?.loadExisting(items),
      getFiles: () => elRef.value?.getFiles() ?? [],
      getRemovedExisting: () => elRef.value?.getRemovedExisting() ?? [],
      clearRemovedExisting: () => elRef.value?.clearRemovedExisting(),
      getGroupId: () => elRef.value?.groupId ?? null,
      downloadFile: (id) => elRef.value?.downloadFile(id),
      downloadSelected: () => elRef.value?.downloadSelected(),
      getDownloadUrl: (id) => elRef.value?.getDownloadUrl(id) ?? null,
      retryFile: (id) => elRef.value?.retryFile(id),
      setFileMeta: (id, meta) => elRef.value?.setFileMeta(id, meta),
      getChangedMeta: () => elRef.value?.getChangedMeta() ?? [],
      clearChangedMeta: () => elRef.value?.clearChangedMeta(),
      cancelUpload: (id) => elRef.value?.cancelUpload(id),
      cancelAll: () => elRef.value?.cancelAll(),
      getOrder: () => elRef.value?.getOrder() ?? [],
      isOrderChanged: () => elRef.value?.isOrderChanged ?? false,
      clearOrderChanged: () => elRef.value?.clearOrderChanged(),
      // 원본 <file-upload> 요소 (FileUploadElement.uploadAll / validateAll 에 넘길 때)
      get element() { return elRef.value; },
      // 집계·검증 (삭제 표시 제외 기준)
      getTotalSize: () => elRef.value?.totalSize ?? 0,
      getTotalRowSize: () => elRef.value?.totalRowSize ?? 0,
      getSummary: () => elRef.value?.getSummary(),
      validate: (options) => elRef.value?.validate(options),
    });

    const flag = (on) => (on ? '' : null); // boolean 속성: 있으면 '', 없으면 제거
    const detail = (name) => (e) => emit(name, e.detail);

    return () => h('file-upload', {
      ref: elRef,
      name: props.name,
      multiple: flag(props.multiple),
      accept: props.accept,
      exclude: props.exclude,
      'max-size': props.maxSize,
      'max-files': props.maxFiles,
      preview: flag(props.preview),
      'preview-mode': props.previewMode,
      mode: props.mode,
      action: props.action,
      method: props.method,
      'presign-endpoint': props.presignEndpoint,
      'auto-upload': flag(props.autoUpload),
      disabled: flag(props.disabled),
      readonly: flag(props.readonly || !props.editable),
      variant: props.variant,
      label: props.label,
      height: props.height,
      resizable: flag(props.resizable),
      'min-height': props.minHeight,
      'max-height': props.maxHeight,
      'max-total-size': props.maxTotalSize,
      required: flag(props.required),
      'min-files': props.minFiles,
      'progress-modal': flag(props.progressModal),
      'progress-modal-text': props.progressModalText,
      'download-url': props.downloadUrl,
      'download-zip-url': props.downloadZipUrl,
      categories: Array.isArray(props.categories) ? JSON.stringify(props.categories) : props.categories,
      'category-keys': props.categoryKeys,
      'category-required': flag(props.categoryRequired),
      describe: flag(props.describe),
      'category-label': props.categoryLabel,
      'describe-label': props.describeLabel,
      locale: props.locale,
      'field-group-id': props.fieldGroupId,
      'field-category': props.fieldCategory,
      'field-description': props.fieldDescription,
      'field-sort-order': props.fieldSortOrder,
      'upload-timeout': props.uploadTimeout,
      'response-timeout': props.responseTimeout,
      'max-concurrent': props.maxConcurrent,
      'no-duplicate': flag(props.noDuplicate),
      'form-name': props.formName,
      'form-delete-name': props.formDeleteName,
      'form-order-name': props.formOrderName,

      onFilesChange: (e) => emit('files-change', e.detail.files),
      onValidateError: detail('validate-error'),
      onUploadStart: detail('upload-start'),
      onUploadProgress: detail('upload-progress'),
      onUploadSuccess: detail('upload-success'),
      onUploadError: detail('upload-error'),
      onUploadComplete: (e) => emit('upload-complete', e.detail.results),
      onUploadCancel: detail('upload-cancel'),
      onGroupIdChange: (e) => {
        emit('update:groupId', e.detail.groupId);
        emit('group-id-change', e.detail.groupId);
      },
      onRemoveExisting: detail('remove-existing'),
      onRestoreExisting: detail('restore-existing'),
      onReorder: (e) => emit('reorder', e.detail.files),
      onHeightChange: (e) => emit('height-change', e.detail.height),
      onFileMetaChange: detail('file-meta-change'),
      onAuthError: detail('auth-error'),
      onFileDownload: (e) => emit('file-download', e),
      onDownloadError: detail('download-error'),
    });
  },
};

export default FileUpload;

// 언어 설정·여러 개 한꺼번에 올리기 등에 쓰라고 함께 내보냄
export { FileUploadElement } from './file-upload.js';
