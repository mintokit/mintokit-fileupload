// Node 서버 예제. server/node-express 에서 npm install 을 했을 때만 돌림
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const dir = fileURLToPath(new URL('../server/node-express/', import.meta.url));
const skip = existsSync(join(dir, 'node_modules')) ? false : 'server/node-express 에서 npm install 필요';

const freePort = () => new Promise((resolve) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

async function withServer(env, run) {
  const uploads = mkdtempSync(join(tmpdir(), 'fu-test-'));
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, DEMO_NO_AUTH: '', ...env, PORT: String(port), UPLOAD_DIR: uploads }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', () => reject(new Error('서버가 꺼짐'))); });
    await run(`http://127.0.0.1:${port}/api/files`);
  } finally {
    await new Promise((r) => { child.once('close', r); child.kill(); });
    rmSync(uploads, { recursive: true, force: true });
  }
}
const post = (url, name, body, groupId) => {
  const form = new FormData();
  if (groupId) form.append('groupId', groupId);
  form.append('file', new File([body], name));
  return fetch(url, { method: 'POST', body: form });
};

test('권한 확인을 넣기 전에는 모두 403', { skip }, () => withServer({}, async (url) => {
  assert.equal((await post(url, 'a.txt', 'a')).status, 403);
  assert.equal((await fetch(`${url}?groupId=x`)).status, 403);
}));

test('업로드 · 거부 사유 · 목록 · ZIP · 삭제', { skip }, () => withServer({ DEMO_NO_AUTH: '1' }, async (url) => {
  const a = await (await post(url, '한글.txt', 'AAA')).json();
  const b = await (await post(url, '한글.txt', 'BBB', a.groupId)).json();
  assert.equal(b.groupId, a.groupId);

  const refused = await post(url, 'fake.pdf', 'not pdf');
  assert.equal(refused.status, 400);
  assert.equal((await refused.json()).message, '파일 내용이 확장자와 다릅니다.');

  assert.equal((await (await fetch(`${url}?groupId=${a.groupId}`)).json()).length, 2);
  assert.equal(await (await fetch(`${url}/${a.id}/download`)).text(), 'AAA');

  const zip = Buffer.from(await (await fetch(`${url}/zip?ids=${a.id},${b.id}`)).arrayBuffer());
  assert.equal(zip.subarray(0, 2).toString(), 'PK');
  assert.ok(zip.includes('한글.txt') && zip.includes('한글 (2).txt'));

  assert.equal((await fetch(`${url}/${a.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${url}/${a.id}/download`)).status, 404);
}));
