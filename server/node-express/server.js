/**
 * <file-upload> 서버 예제 (Express).
 *
 *   npm install
 *   node server.js
 *
 * 파일 정보는 메모리(FILES)에 둡니다. 실제로는 DB 테이블로 바꾸세요.
 * ★ 권한 확인은 checkAccess() 에 직접 넣어야 합니다. 넣기 전에는 모든 요청을 403 으로 거부합니다.
 *   권한 확인 없이 시험만 해 보려면: DEMO_NO_AUTH=1 node server.js  (운영에서는 절대 켜지 말 것)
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
  blockedExt: 'exe,bat,cmd,com,msi,msp,scr,pif,cpl,hta,lnk,url,reg,dll,sh,ps1,psm1,vbs,vbe,js,jse,mjs,wsf,wsh,jar,apk,app,dmg,iso,jsp,jspx,jspf,war,php,php3,php4,php5,php7,phtml,phar,asp,aspx,ashx,asmx,cer,cgi,pl,py,html,htm,xhtml,shtml,mht,mhtml,svg,xml,xsl,htaccess',
  allowedExt: '', // 'pdf,hwp,xlsx,png' 처럼 적으면 이것만 허용 (권장). 환경변수 ALLOWED_EXT
};
const configPath = process.env.CONFIG_FILE || path.join(__dirname, 'config.json');
const CONFIG = { ...DEFAULTS, ...(fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {}) };
const setting = (key, env) => process.env[env] || CONFIG[key];
// "exe, .BAT" 또는 ["exe", ".bat"] → Set { "exe", "bat" }
const parseExt = (v) => new Set((Array.isArray(v) ? v : String(v).split(','))
  .map((e) => e.trim().replace(/^\./, '').toLowerCase()).filter(Boolean));

const UPLOAD_DIR = path.resolve(setting('uploadDir', 'UPLOAD_DIR')); // 웹 루트 밖
const BLOCKED_EXT = parseExt(setting('blockedExt', 'BLOCKED_EXT'));
const ALLOWED_EXT = parseExt(setting('allowedExt', 'ALLOWED_EXT'));
const DEMO_NO_AUTH = process.env.DEMO_NO_AUTH === '1';
if (DEMO_NO_AUTH) console.warn('경고: DEMO_NO_AUTH=1 — 누구나 모든 파일을 받고 지울 수 있습니다. 시험용으로만 쓰세요.');
const MAX_SIZE = 20 * 1024 * 1024;
const MAX_IDS = 100; // 한 번에 처리할 수 있는 파일 수 (ZIP·순서 저장)
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const FILES = new Map(); // TODO: DB

// multer는 파일명을 latin1로 읽으므로 UTF-8로 되돌려야 한글이 안 깨짐
const decodeName = (s) => (/[^\x00-\xff]/.test(s) ? s : Buffer.from(s, 'latin1').toString('utf8'));
const originalName = (file) => cleanName(decodeName(file.originalname));

// 사용자가 보낸 파일명 정리.
// 경로(/ 와 \ 둘 다: ZIP 을 풀 때 폴더를 벗어나지 못하게), 글자 방향을 뒤집는 문자(확장자 위장),
// 윈도우가 떼어 버리는 끝의 점·공백("a.exe.")을 없앰
function cleanName(raw) {
  return String(raw ?? '').split(/[/\\]/).pop()
    .replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/[. ]+$/, '')
    .slice(-200) || 'file'; // 너무 길면 확장자가 있는 뒤쪽을 남김
}

// 흔한 형식은 앞부분을 보고 확장자와 맞는지 확인 (HTML 을 .pdf 로 속이는 것 등). 모르는 형식은 통과
function contentMatches(ext, head) {
  const h = head.toString('latin1');
  if (ext === 'pdf') return h.includes('%PDF-');
  if (ext === 'png') return h.startsWith('\x89PNG');
  if (ext === 'jpg' || ext === 'jpeg') return h.startsWith('\xff\xd8\xff');
  if (ext === 'gif') return h.startsWith('GIF8');
  if (['zip', 'docx', 'xlsx', 'pptx', 'hwpx'].includes(ext)) return h.startsWith('PK');
  return true;
}
function readHead(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(1024);
    return buf.subarray(0, fs.readSync(fd, buf, 0, 1024, 0));
  } finally { fs.closeSync(fd); }
}
const extOf = (name) => (name.includes('.') ? name.split('.').pop().toLowerCase() : '');
const extAllowed = (ext) => !BLOCKED_EXT.has(ext) && (!ALLOWED_EXT.size || ALLOWED_EXT.has(ext));

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomUUID()), // 디스크엔 사용자 파일명을 쓰지 않음
  }),
  limits: { fileSize: MAX_SIZE, files: 1, fields: 20, fieldSize: 10 * 1024 },
  fileFilter: (req, file, cb) => cb(null, extAllowed(extOf(originalName(file)))),
});

const toJson = (f) => ({
  id: f.id, groupId: f.groupId, name: f.name, size: f.size,
  category: f.category, description: f.description, sortOrder: f.sortOrder,
  downloadUrl: `/api/files/${f.id}/download`,
});
// undefined/null 은 빈 문자열로, 너무 길면 자름
const clip = (v, max) => String(v ?? '').trim().slice(0, max);

/**
 * ★ 여기를 채우세요. 통과면 true, 막으려면 false (403).
 *   groupId === null  새 글의 첫 업로드 → 로그인했는지만 확인
 *   groupId 있음      로그인 사용자가 이 그룹(게시글·문서)을 볼 수 있는지 확인
 *                     (방금 발급되어 아직 글이 없는 그룹은 발급받은 본인만 통과)
 */
function checkAccess(req, groupId) {
  return DEMO_NO_AUTH;
}

// 같은 파일을 수백 번 넣어 서버에 부하를 주지 못하게 중복을 빼고 개수를 제한
function limitIds(res, ids) {
  const unique = [...new Set(ids.map(String))];
  if (unique.length && unique.length <= MAX_IDS) return unique;
  res.status(400).json({ message: `파일은 한 번에 1~${MAX_IDS}개까지 처리할 수 있습니다.` });
  return null;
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
  if (!checkAccess(req, null)) return res.status(403).end(); // 로그인 안 했으면 파일을 받기 전에 끊음
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? '파일 용량이 너무 큽니다.' : err.message });
    if (!req.file) return res.status(400).json({ message: '업로드할 수 없는 파일 형식입니다.' });

    const refuse = (status, message) => fs.rm(req.file.path, { force: true }, () => res.status(status).json({ message }));
    const given = clip(req.body.groupId, 64);
    if (given && !checkAccess(req, given)) return refuse(403, '권한이 없습니다.'); // 남의 그룹에 끼워 넣지 못하게
    if (!req.file.size) return refuse(400, '빈 파일입니다.');
    if (!contentMatches(extOf(originalName(req.file)), readHead(req.file.path))) return refuse(400, '파일 내용이 확장자와 다릅니다.');

    const groupId = given || crypto.randomUUID();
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
  const ids = limitIds(res, Array.isArray(req.body?.ids) ? req.body.ids : []);
  if (!ids) return;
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
  const { category, description } = req.body || {};
  if (category !== undefined) f.category = clip(category, 50);
  if (description !== undefined) f.description = clip(description, 200);
  res.json(toJson(f));
});

/** 그룹의 파일 목록 → 화면에서 loadExisting() 에 그대로 */
app.get('/api/files', (req, res) => {
  const groupId = clip(req.query.groupId, 64);
  if (!groupId) return res.status(400).json({ message: 'groupId가 필요합니다.' });
  if (!checkAccess(req, groupId)) return res.status(403).end();
  res.json([...FILES.values()].filter((f) => f.groupId === groupId).sort((a, b) => a.sortOrder - b.sortOrder).map(toJson));
});

app.get('/api/files/zip', (req, res) => {
  const ids = limitIds(res, String(req.query.ids || '').split(',').filter(Boolean));
  if (!ids) return;
  const files = [];
  for (const id of ids) {
    const f = find(req, res, id);
    if (!f) return;
    files.push(f);
  }
  res.set('Cache-Control', 'private, no-store');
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
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
  res.download(path.join(UPLOAD_DIR, f.stored), f.name, { headers: { 'Content-Type': 'application/octet-stream' } });
});

app.delete('/api/files/:id', (req, res) => {
  const f = find(req, res, req.params.id);
  if (!f) return;
  FILES.delete(f.id);
  fs.rm(path.join(UPLOAD_DIR, f.stored), { force: true }, () => res.status(204).end());
});

app.listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
