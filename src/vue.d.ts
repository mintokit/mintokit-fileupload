import type { DefineComponent } from 'vue';
import type { FileUploadHandle, FileUploadOptions } from './wrapper.js';

/** 이벤트: @files-change, @upload-complete 등 (README 9-3). 그룹아이디는 v-model:group-id */
export const FileUpload: DefineComponent<FileUploadOptions, FileUploadHandle>;
export default FileUpload;
export { FileUploadElement } from './file-upload.js';
export type { FileUploadHandle, FileUploadOptions } from './wrapper.js';
