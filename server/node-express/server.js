/**
 * <file-upload> 서버 예제 (Express).
 *
 *   npm install
 *   node server.js
 *
 * 파일 정보는 메모리(FILES)에 둡니다. 실제로는 DB 테이블로 바꾸세요.
 * 권한 확인(이 사용자가 이 그룹의 파일을 볼 수 있는지)은 checkAccess() 자리에 넣으세요.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const archiver = require('archiver');

// ---- 설정 ----
// 우선순위: 환경변수 > config.json > 기본값
//   config.json  { "uploadDir": "/data/uploads", "blockedExt": "exe,bat,sh" }
//   환경변수      UPLOAD_DIR=/data/uploads  BLOCKED_EXT=exe,bat,sh   (CONFIG_FILE 로 설정 파일 경로 변경)
const DEFAULTS = {
  uploadDir: './uploads',
  blockedExt: 'exe,bat,cmd,com,msi,sh,ps1,vbs,js,jar,jsp,jspx,php,asp,aspx,html,htm,svg',
};
const configPath = process.env.CONFIG_FILE || path.join(__dirname, 'config.json');
const CONFIG = { ...DEFAULTS, ...(fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {}) };
const setting = (key, env) => process.env[env] || CONFIG[key];
// "exe, .BAT" 또는 ["exe", ".bat"] → Set { "exe", "bat" }
const parseExt = (v) => new Set((Array.isArray(v) ? v : String(v).split(','))
  .map((e) => e.trim().replace(/^\./, '').toLowerCase()).filter(Boolean));

const UPLOAD_DIR = path.resolve(setting('uploadDir', 'UPLOAD_DIR')); // 웹 루트 밖
const BLOCKED_EXT = parseExt(setting('blockedExt', 'BLOCKED_EXT'));
const MAX_SIZE = 20 * 1024 * 1024;
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const FILES = new Map(); // TODO: DB

// multer는 파일명을 latin1로 읽으므로 UTF-8로 되돌려야 한글이 안 깨짐
const originalName = (file) => path.basename(Buffer.from(file.originalname, 'latin1').toString('utf8'));
const extOf = (name) => path.extname(name).slice(1).toLowerCase();

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomUUID()), // 디스크엔 사용자 파일명을 쓰지 않음
  }),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => cb(null, !BLOCKED_EXT.has(extOf(originalName(file)))),
});

const toJson = (f) => ({
  id: f.id, groupId: f.groupId, name: f.name, size: f.size,
  category: f.category, description: f.description, sortOrder: f.sortOrder,
  downloadUrl: `/api/files/${f.id}/download`,
});
// undefined/null 은 빈 문자열로, 너무 길면 자름
const clip = (v, max) => String(v ?? '').trim().slice(0, max);

function checkAccess(req, groupId) {
  // TODO: 로그인 사용자가 이 groupId(게시글·문서)를 볼 수 있는지 확인하고, 아니면 403
  return true;
}

function find(req, res, id) {
  const f = FILES.get(id);
  if (!f) { res.status(404).json({ message: '파일이 없습니다.' }); return null; }
  if (!checkAccess(req, f.groupId)) { res.status(403).end(); return null; }
  return f;
}

/** ZIP 안에서 같은 이름이 겹치면 "이름 (2).pdf" */
function uniqueName(name, used) {
  const ext = path.extname(name);
  const base = name.slice(0, name.length - ext.length);
  let candidate = name;
  for (let n = 2; used.has(candidate); n += 1) candidate = `${base} (${n})${ext}`;
  used.add(candidate);
  return candidate;
}

const app = express();

app.post('/api/files', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? '파일 용량이 너무 큽니다.' : err.message });
    if (!req.file) return res.status(400).json({ message: '업로드할 수 없는 파일 형식입니다.' });

    const groupId = req.body.groupId || crypto.randomUUID();
    // TODO: 기존 groupId면 현재 사용자가 그 그룹에 파일을 붙일 권한이 있는지 확인
    const f = {
      id: crypto.randomUUID(), groupId, name: originalName(req.file), size: req.file.size, stored: req.file.filename,
      category: clip(req.body.category, 50), description: clip(req.body.description, 200),
      sortOrder: Number(req.body.sortOrder) || 0,
    };
    FILES.set(f.id, f);
    res.json(toJson(f));
  });
});

/** 순서 저장: { "ids": [13, 12, ...] } 순서대로 1, 2, 3 … (화면의 getOrder()) */
app.put('/api/files/order', express.json(), (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  for (const [i, id] of ids.entries()) {
    const f = find(req, res, String(id));
    if (!f) return;
    f.sortOrder = i + 1;
  }
  res.status(204).end();
});

/** 문서종류·설명 수정 (화면의 getChangedMeta() 를 저장할 때) */
app.patch('/api/files/:id', express.json(), (req, res) => {
  const f = find(req, res, req.params.id);
  if (!f) return;
  if ('category' in req.body) f.category = clip(req.body.category, 50);
  if ('description' in req.body) f.description = clip(req.body.description, 200);
  res.json(toJson(f));
});

/** 그룹의 파일 목록 → 화면에서 loadExisting() 에 그대로 */
app.get('/api/files', (req, res) => {
  const { groupId } = req.query;
  if (!groupId) return res.status(400).json({ message: 'groupId가 필요합니다.' });
  if (!checkAccess(req, groupId)) return res.status(403).end();
  res.json([...FILES.values()].filter((f) => f.groupId === groupId).sort((a, b) => a.sortOrder - b.sortOrder).map(toJson));
});

app.get('/api/files/zip', (req, res) => {
  const ids = String(req.query.ids || '').split(',').filter(Boolean);
  const files = [];
  for (const id of ids) {
    const f = find(req, res, id);
    if (!f) return;
    files.push(f);
  }
  res.attachment('첨부파일.zip'); // 한글 파일명도 filename*=UTF-8''... 로 내려감
  const zip = archiver('zip');
  zip.on('error', () => res.destroy());
  zip.pipe(res);
  const used = new Set();
  files.forEach((f) => zip.file(path.join(UPLOAD_DIR, f.stored), { name: uniqueName(f.name, used) }));
  zip.finalize();
});

app.get('/api/files/:id/download', (req, res) => {
  const f = find(req, res, req.params.id);
  if (!f) return;
  res.set('X-Content-Type-Options', 'nosniff');
  res.download(path.join(UPLOAD_DIR, f.stored), f.name, { headers: { 'Content-Type': 'application/octet-stream' } });
});

app.delete('/api/files/:id', (req, res) => {
  const f = find(req, res, req.params.id);
  if (!f) return;
  FILES.delete(f.id);
  fs.rm(path.join(UPLOAD_DIR, f.stored), { force: true }, () => res.status(204).end());
});

app.listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
