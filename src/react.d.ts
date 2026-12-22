import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from 'react';
import type { FileItem, FileUploadEventDetails, FileUploadEventMap } from './file-upload.js';
import type { FileUploadHandle, FileUploadOptions } from './wrapper.js';

type Detail<K extends keyof FileUploadEventDetails> = (detail: FileUploadEventDetails[K]) => void;

export interface FileUploadProps extends FileUploadOptions {
  style?: CSSProperties;
  className?: string;
  onFilesChange?: (files: FileItem[]) => void;
  onValidateError?: Detail<'validate-error'>;
  onUploadStart?: Detail<'upload-start'>;
  onProgress?: Detail<'upload-progress'>;
  onSuccess?: Detail<'upload-success'>;
  onError?: Detail<'upload-error'>;
  onCancel?: Detail<'upload-cancel'>;
  onComplete?: (results: FileItem[]) => void;
  onGroupIdChange?: (groupId: string | number | null) => void;
  onRemoveExisting?: Detail<'remove-existing'>;
  onRestoreExisting?: Detail<'restore-existing'>;
  onReorder?: (files: FileItem[]) => void;
  onHeightChange?: (height: string | null) => void;
  onMetaChange?: Detail<'file-meta-change'>;
  onAuthError?: Detail<'auth-error'>;
  /** event.preventDefault() 로 다운로드를 막을 수 있음 */
  onDownload?: (event: FileUploadEventMap['file-download']) => void;
  onDownloadError?: Detail<'download-error'>;
}

export const FileUpload: ForwardRefExoticComponent<FileUploadProps & RefAttributes<FileUploadHandle>>;
export default FileUpload;
export { FileUploadElement } from './file-upload.js';
export type { FileUploadHandle, FileUploadOptions } from './wrapper.js';
