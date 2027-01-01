export type FileStatus = 'pending' | 'uploading' | 'success' | 'error' | 'existing' | 'removed';
export type Locale = 'ko' | 'en' | 'ja' | 'zh' | 'auto' | (string & {});

/** 목록의 파일 하나 */
export interface FileItem {
  id: string;
  serverId: string | number | null;
  groupId: string | number | null;
  file: File | null;
  name: string;
  size: number;
  status: FileStatus;
  progress: number;
  previewUrl: string | null;
  downloadUrl: string | null;
  category: string;
  description: string;
  error: string | null;
  response: unknown;
}

/** loadExisting() 에 넣는 서버 파일. field-* 로 바꾼 이름도 그대로 넣을 수 있음 */
export interface ExistingFile {
  id: string | number;
  name: string;
  size: number;
  groupId?: string | number | null;
  url?: string | null;
  downloadUrl?: string | null;
  category?: string | number | null;
  description?: string | null;
  [key: string]: unknown;
}

export type Categories = string | Array<string | number | Record<string, unknown>>;

export interface UploadResult { groupId: string | number | null; files: FileItem[] }
export interface UploadOptions {
  modal?: boolean;
  only?: string[];
  onProgress?: (loaded: number, total: number, done: number, count: number) => void;
}

export type ValidationCode =
  | 'uploading' | 'required' | 'min-files' | 'max-files' | 'max-total-size'
  | 'category-required' | 'upload-error' | 'not-uploaded';
export interface ValidationError { code: ValidationCode; message: string }
export interface ValidationResult<E extends ValidationError = ValidationError> { valid: boolean; message: string; errors: E[] }
export interface ValidateOptions { required?: boolean; minFiles?: number; uploaded?: boolean }

export interface Summary {
  totalSize: number; totalRowSize: number; newSize: number; newRowSize: number;
  removedRowSize: number; errorRowSize: number; remainingSize: number; remainingRowSize: number;
  isUploading: boolean; isDirty: boolean;
}

export interface ChangedMeta {
  id: string; serverId: string | number; groupId: string | number | null; name: string;
  category: string; description: string; [key: string]: unknown;
}
export interface OrderItem { id: string; serverId: string | number; sortOrder: number; [key: string]: unknown }

export type Uploader = (item: FileItem, onProgress: (loaded: number, total: number) => void, signal: AbortSignal) => Promise<any>;
export type Downloader = (item: FileItem) => Promise<void> | void;
export type ResponseIdMapper = (response: any) => {
  serverId?: string | number | null; groupId?: string | number | null; downloadUrl?: string | null;
};
export type PresignRequestBuilder = (file: File, groupId: string | number | null) => unknown;

export interface ExistingFileDetail { id: string; serverId: string | number; groupId: string | number | null; name: string }
export interface MetaChangeDetail {
  id: string; serverId: string | number | null; groupId: string | number | null; name: string;
  category: string; categoryName: string; description: string;
}
export type RejectCode =
  | 'folderError' | 'tooMany' | 'emptyFile' | 'duplicate' | 'blockedType' | 'notAllowedType'
  | 'tooBig' | 'tooBigTotal' | 'undoTooMany' | 'undoTooBig';

/** 이벤트 이름 → e.detail */
export interface FileUploadEventDetails {
  'files-change': { files: FileItem[] };
  'validate-error': { file: { name: string }; reason: string; code: RejectCode };
  'upload-start': { id: string; file: File };
  'upload-progress': { id: string; file: File; loaded: number; total: number; percent: number };
  'upload-success': { id: string; file: File; response: unknown; serverId: string | number | null; groupId: string | number | null };
  'upload-error': { id: string; file: File; error: string };
  'upload-cancel': { id: string; file: File };
  'upload-complete': { results: FileItem[]; groupId: string | number | null };
  'group-id-change': { groupId: string | number | null };
  'remove-existing': ExistingFileDetail;
  'restore-existing': ExistingFileDetail;
  'reorder': { files: FileItem[] };
  'height-change': { height: string | null };
  'file-download': { ids: string[]; files: FileItem[]; url: string | null };
  'download-error': { ids: string[]; error: string };
  'file-meta-change': MetaChangeDetail;
  'auth-error': { status: number; phase: 'upload' | 'presign' | 'download' };
}
export type FileUploadEventMap = { [K in keyof FileUploadEventDetails]: CustomEvent<FileUploadEventDetails[K]> };

/** 래퍼(ref)에서도 똑같이 쓰는 메서드 */
export interface FileUploadMethods {
  upload(options?: UploadOptions): Promise<UploadResult>;
  /** 글 저장이 끝난 뒤 호출. 지금 화면을 "저장된 상태"로 만듦 */
  markSaved(): void;
  /** 전체 초기화. 그룹아이디도 비움 (keepGroupId: true 면 남김) */
  clear(options?: { keepGroupId?: boolean }): void;
  addFiles(files: Iterable<File> | ArrayLike<File> | null): void;
  removeFile(id: string): void;
  restoreFile(id: string): void;
  deleteSelected(): void;
  deleteAll(): void;
  loadExisting(items: ExistingFile[]): void;
  getFiles(): FileItem[];
  getRemovedExisting(): FileItem[];
  clearRemovedExisting(): void;
  downloadFile(id: string): Promise<void>;
  downloadSelected(): Promise<void>;
  getDownloadUrl(id: string): string | null;
  retryFile(id: string): Promise<unknown>;
  setFileMeta(id: string, meta: { category?: string | number; description?: string }): void;
  getChangedMeta(): ChangedMeta[];
  clearChangedMeta(): void;
  cancelUpload(id: string): void;
  cancelAll(): void;
  getOrder(): OrderItem[];
  clearOrderChanged(): void;
  getSummary(): Summary;
  validate(options?: ValidateOptions): ValidationResult;
}

export class FileUploadElement extends HTMLElement {
  accept: string;
  multiple: boolean;
  preview: boolean;
  previewMode: 'hover' | 'modal';
  autoUpload: boolean;
  mode: 'multipart' | 'presigned' | 'manual';
  variant: 'cards' | 'grid';
  label: string;
  maxSize: number | null;
  maxFiles: number | null;
  maxTotalSize: number | null;
  maxConcurrent: number;
  uploadTimeout: number | null;
  responseTimeout: number | null;
  noDuplicate: boolean;
  progressModal: boolean;
  progressModalText: string;
  height: string | null;
  resizable: boolean;
  readonly: boolean;
  editable: boolean;
  describe: boolean;
  categoryLabel: string;
  describeLabel: string;
  locale: Locale;
  get categories(): Array<{ code: string; name: string }>;
  set categories(value: Categories | null | undefined);

  groupId: string | number | null;
  headers: Record<string, string>;
  uploader: Uploader | null;
  downloader: Downloader | null;
  presignRequestBuilder: PresignRequestBuilder | null;
  responseIdMapper: ResponseIdMapper | null;

  readonly totalSize: number;
  readonly totalRowSize: number;
  readonly newSize: number;
  readonly newRowSize: number;
  readonly removedRowSize: number;
  readonly errorRowSize: number;
  readonly remainingSize: number;
  readonly remainingRowSize: number;
  readonly isUploading: boolean;
  readonly isDirty: boolean;
  readonly isOrderChanged: boolean;

  /** 문서종류 코드 → 보이는 이름 */
  categoryName(code: string | number): string;

  addEventListener<K extends keyof FileUploadEventMap>(type: K, listener: (this: FileUploadElement, ev: FileUploadEventMap[K]) => any, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: HTMLElement, ev: HTMLElementEventMap[K]) => any, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;

  /** 화면 전체의 기본 언어 */
  static locale: Locale;
  static addLocale(code: string, messages: Record<string, string>): void;
  static getMessages(code: string): Record<string, string>;
  static formatBytes(bytes: number): string;
  static uploadAll(elements: Array<FileUploadElement | null | undefined>, options?: { text?: string; modal?: boolean }): Promise<void>;
  static validateAll(elements: Array<FileUploadElement | null | undefined>, options?: ValidateOptions):
    ValidationResult<ValidationError & { element: FileUploadElement; label: string }>;
}
export interface FileUploadElement extends FileUploadMethods {}

declare global {
  interface HTMLElementTagNameMap { 'file-upload': FileUploadElement }
}
