<!--
  게시글 수정 화면 — Vue 3 + 카드형.
  board: { id, title, atchFileId, files: [{ id, name, size, url? }] }  (게시글 조회 API 응답)

  래퍼(FileUpload) 없이 <file-upload> 태그를 바로 쓰려면 README 1-3 의 설정이 필요합니다.
-->
<template>
  <div>
    <input v-model="title" />

    <FileUpload
      ref="attachRef"
      variant="cards"
      name="file"
      multiple
      required
      :min-files="2"
      preview
      preview-mode="hover"
      v-model:group-id="fileGrpId"
      mode="multipart"
      action="/api/files"
      :response-id-mapper="(res) => ({ serverId: res.fileSn, groupId: res.atchFileId })"
      accept=".jpg,.png,.pdf,.hwp,.xlsx,.docx"
      exclude=".exe,.bat,.cmd,.sh,.msi"
      :max-size="10 * 1024 * 1024"
      :max-total-size="50 * 1024 * 1024"
      :max-files="10"
      :height="height"
      resizable
      @height-change="onHeightChange"
      progress-modal
      progress-modal-text="첨부파일을 저장하고 있습니다"
      @validate-error="(e) => console.warn(e.file.name, e.reason)"
    />

    <button :disabled="saving" @click="save">저장</button>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { FileUpload } from '@mintokit/file-upload/vue';

const props = defineProps({ board: { type: Object, required: true } });

const attachRef = ref(null);
const title = ref(props.board.title);
const fileGrpId = ref(props.board.atchFileId); // 새 글이면 null → 저장할 때 서버가 발급한 값이 들어옴
const height = ref(localStorage.getItem('attach-height') || '320px');
const saving = ref(false);

// 화면 진입 시 기존 첨부파일 표시
onMounted(() => attachRef.value.loadExisting(props.board.files));

function onHeightChange(h) {
  height.value = h;
  localStorage.setItem('attach-height', h || '');
}

async function save() {
  const before = attachRef.value.validate(); // 필수·최소 개수·용량 검사
  if (!before.valid) return alert(before.message);

  saving.value = true;
  try {
    await attachRef.value.upload(); // 신규 파일만 전송, 진행률 팝업 자동

    const after = attachRef.value.validate({ uploaded: true }); // 실패·미업로드 파일 검사
    if (!after.valid) return alert(after.message);

    const res = await fetch('/api/board/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: props.board.id,
        title: title.value,
        atchFileId: fileGrpId.value,
        deleteFileIds: attachRef.value.getRemovedExisting().map((f) => f.serverId),
      }),
    });
    if (res.ok) attachRef.value.clearRemovedExisting();
  } finally {
    saving.value = false;
  }
}
</script>
