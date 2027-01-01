// React · Vue 래퍼가 함께 쓰는 설정
import type { Categories, Downloader, FileUploadElement, FileUploadMethods, Locale, PresignRequestBuilder, ResponseIdMapper, Uploader } from './file-upload.js';

/** React · Vue 공통 설정 */
export interface FileUploadOptions {
  name?: string;
  multiple?: boolean;
  accept?: string;
  exclude?: string;
  maxSize?: number;
  maxFiles?: number;
  maxTotalSize?: number;
  noDuplicate?: boolean;
  preview?: boolean;
  previewMode?: 'hover' | 'modal';
  mode?: 'multipart' | 'presigned' | 'manual';
  action?: string;
  method?: string;
  presignEndpoint?: string;
  autoUpload?: boolean;
  maxConcurrent?: number;
  uploadTimeout?: number;
  responseTimeout?: number;
  disabled?: boolean;
  editable?: boolean;
  readonly?: boolean;
  variant?: 'cards' | 'grid';
  label?: string;
  height?: string;
  resizable?: boolean;
  minHeight?: string;
  maxHeight?: string;
  required?: boolean;
  minFiles?: number;
  groupId?: string | number | null;
  progressModal?: boolean;
  progressModalText?: string;
  categories?: Categories | null;
  categoryKeys?: string;
  categoryRequired?: boolean;
  categoryLabel?: string;
  describe?: boolean;
  describeLabel?: string;
  locale?: Locale;
  fieldGroupId?: string;
  fieldCategory?: string;
  fieldDescription?: string;
  fieldSortOrder?: string;
  formName?: string;
  formDeleteName?: string;
  formOrderName?: string;
  downloadUrl?: string;
  downloadZipUrl?: string;
  headers?: Record<string, string>;
  uploader?: Uploader;
  downloader?: Downloader;
  presignRequestBuilder?: PresignRequestBuilder;
  responseIdMapper?: ResponseIdMapper;
}

/** ref.current 로 쓰는 것 */
export interface FileUploadHandle extends FileUploadMethods {
  getGroupId(): string | number | null;
  getTotalSize(): number;
  getTotalRowSize(): number;
  isOrderChanged(): boolean;
  readonly element: FileUploadElement | null;
}

