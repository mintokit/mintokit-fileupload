import assert from 'node:assert/strict';
import { after, before, beforeEach, afterEach, describe, test } from 'node:test';
import { start } from './helper.js';

let env;
let page;
before(async () => { env = await start(); });
after(() => env?.stop());
beforeEach(async () => { page = await env.page(); });
afterEach(() => page.close());

describe('1개 모드 (multiple 없음)', () => {
  test('새 파일로 바꾸면 기존 파일은 삭제 목록에 들어감', async () => {
    const r = await page.evaluate(() => {
      const el = make();
      let changes = 0;
      el.loadExisting([OLD]);
      el.addEventListener('files-change', () => { changes += 1; });
      el.addFiles([file('new.pdf')]);
      return { states: states(el), removed: removedIds(el), count: el.totalRowSize, changes };
    });
    assert.deepEqual(r, { states: ['old.pdf:removed', 'new.pdf:pending'], removed: ['OLD'], count: 1, changes: 1 });
  });

  test('제한에 걸린 파일이나 글자를 놓으면 기존 파일은 그대로', async () => {
    const r = await page.evaluate(async () => {
      const el = make({ accept: '.pdf' });
      el.loadExisting([OLD]);
      el.addFiles([file('bad.exe')]);
      const dt = new DataTransfer();
      dt.setData('text/plain', 'hi');
      el.shadowRoot.querySelector('.panel').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
      await new Promise((ok) => setTimeout(ok, 20));
      return { states: states(el), removed: removedIds(el) };
    });
    assert.deepEqual(r, { states: ['old.pdf:existing'], removed: [] });
  });

  test('안 올린 파일은 바로 교체되고, 둘 이상 넣으면 1개라고 안내', async () => {
    const r = await page.evaluate(() => {
      const el = make();
      const reasons = [];
      el.addEventListener('validate-error', (e) => reasons.push(e.detail.reason));
      el.addFiles([file('a.txt')]);
      el.addFiles([file('b.txt'), file('c.txt')]);
      return { states: states(el), reasons };
    });
    assert.deepEqual(r.states, ['b.txt:pending']);
    assert.match(r.reasons[0], /최대 1개/);
  });

  test('새 파일을 빼야 기존 파일을 되돌릴 수 있음', async () => {
    const r = await page.evaluate(() => {
      const el = make();
      el.loadExisting([OLD]);
      el.addFiles([file('new.pdf')]);
      const [old, added] = el.getFiles();
      el.restoreFile(old.id);
      const blocked = states(el);
      el.removeFile(added.id);
      el.restoreFile(old.id);
      return { blocked, restored: states(el), removed: removedIds(el) };
    });
    assert.deepEqual(r, { blocked: ['old.pdf:removed', 'new.pdf:pending'], restored: ['old.pdf:existing'], removed: [] });
  });

  test('카드형: 기존 파일을 지우면 추가 버튼이 나옴', async () => {
    const r = await page.evaluate(() => {
      const el = make();
      el.loadExisting([OLD]);
      const has = () => !!el.shadowRoot.querySelector('[data-add-tile]');
      const before = has();
      el.removeFile(el.getFiles()[0].id);
      return [before, has()];
    });
    assert.deepEqual(r, [false, true]);
  });

  test('올리는 중에 바꾸면 앞의 업로드는 취소됨', async () => {
    const r = await page.evaluate(async () => {
      const el = make({ action: '/upload?delay=300' });
      el.addFiles([file('a.txt')]);
      const first = el.upload();
      await new Promise((ok) => setTimeout(ok, 50));
      el.addFiles([file('b.txt')]);
      await first;
      await el.upload();
      return { states: states(el), removed: removedIds(el) };
    });
    assert.deepEqual(r, { states: ['b.txt:success'], removed: [] });
  });
});

describe('저장과 초기화', () => {
  test('markSaved: 저장된 상태가 되고 지운 파일은 되돌릴 수 없음', async () => {
    const r = await page.evaluate(async () => {
      const el = make({ multiple: '', action: '/upload', variant: 'grid' });
      el.loadExisting([OLD, { id: 'KEEP', name: 'keep.pdf', size: 5 }]);
      el.addFiles([file('new.txt')]);
      el.removeFile(el.getFiles()[0].id);
      el.setFileMeta(el.getFiles()[1].id, { description: '메모' });
      await el.upload();
      const dirtyBefore = el.isDirty;
      el.markSaved();
      const saved = { states: states(el), dirty: el.isDirty, removed: removedIds(el), meta: el.getChangedMeta().length, group: el.groupId };
      // 저장한 파일을 지웠다 되돌려도 저장된 상태 그대로
      const id = el.getFiles()[1].id;
      el.removeFile(id);
      el.restoreFile(id);
      return { dirtyBefore, saved, again: [states(el)[1], el.isDirty] };
    });
    assert.deepEqual(r, {
      dirtyBefore: true,
      saved: { states: ['keep.pdf:existing', 'new.txt:existing'], dirty: false, removed: [], meta: 0, group: 'G1' },
      again: ['new.txt:existing', false],
    });
  });

  test('markSaved: 안 올린 파일은 남고 isDirty 도 유지', async () => {
    const r = await page.evaluate(() => {
      const el = make({ multiple: '' });
      el.addFiles([file('new.txt')]);
      el.markSaved();
      return [states(el), el.isDirty];
    });
    assert.deepEqual(r, [['new.txt:pending'], true]);
  });

  test('clear: 삭제 목록과 그룹아이디를 비움', async () => {
    const r = await page.evaluate(() => ['group-id', 'file-grp-id'].map((attr) => {
      const run = (options) => {
        const el = make({ multiple: '', [attr]: 'POST-A' });
        el.loadExisting([OLD]);
        el.removeFile(el.getFiles()[0].id);
        el.clear(options);
        return [states(el).length, removedIds(el).length, el.groupId, el.isDirty];
      };
      return [run(), run({ keepGroupId: true })];
    }));
    const expected = [[0, 0, null, false], [0, 0, 'POST-A', false]];
    assert.deepEqual(r, [expected, expected]);
  });

  test('clearRemovedExisting: 화면에서도 빠짐', async () => {
    const r = await page.evaluate(() => {
      const el = make({ multiple: '' });
      el.loadExisting([OLD]);
      el.removeFile(el.getFiles()[0].id);
      el.clearRemovedExisting();
      return [states(el), el.isDirty];
    });
    assert.deepEqual(r, [[], false]);
  });
});

describe('업로드 실패', () => {
  const upload = (query, attrs = {}) => page.evaluate(async ([q, a]) => {
    const el = make({ multiple: '', variant: 'grid', action: `/upload?${q}`, ...a });
    el.addFiles([file('a.txt')]);
    await el.upload();
    return { status: el.getFiles()[0].status, error: el.getFiles()[0].error, shown: el.shadowRoot.querySelector('.row-error')?.textContent ?? null, html: !!el.shadowRoot.querySelector('.row-error b') };
  }, [query, attrs]);
  const q = (status, body) => new URLSearchParams({ status, body: JSON.stringify(body) }).toString();

  test('서버가 보낸 사유를 보여 줌 (message, detail)', async () => {
    assert.deepEqual(await upload(q(400, { message: '빈 파일입니다.' })), { status: 'error', error: '빈 파일입니다.', shown: '빈 파일입니다.', html: false });
    assert.equal((await upload(q(400, { message: '', detail: '<b>너무 큼</b>' }))).shown, '<b>너무 큼</b>');
  });

  test('사유가 없거나 5xx 면 기본 문구', async () => {
    assert.equal((await upload(q(400, { error: 'Bad Request' }))).error, '업로드 실패 (status 400)');
    assert.equal((await upload(q(422, { detail: [{ loc: ['file'] }] }))).error, '업로드 실패 (status 422)');
    assert.equal((await upload(q(500, { message: 'NullPointerException' }))).error, '업로드 실패 (status 500)');
    assert.equal((await upload(q(401, { message: 'x' }))).error, '로그인이 만료되었습니다. 다시 로그인해 주세요.');
  });

  test('upload-timeout 은 서버가 저장하는 시간을 재지 않고, response-timeout 이 잼', async () => {
    assert.equal((await upload('delay=900', { 'upload-timeout': '0.3' })).status, 'success');
    const late = await upload('delay=900', { 'response-timeout': '0.3' });
    assert.equal(late.status, 'error');
    assert.match(late.error, /서버 응답이 없어/);
  });
});

test('수정불가 화면은 required 여도 폼 전송을 막지 않음', async () => {
  const r = await page.evaluate(() => [{ readonly: '' }, { editable: 'false' }, {}].map((attrs) => {
    const form = document.body.appendChild(document.createElement('form'));
    const el = make({ required: '', 'min-files': '2', 'form-name': 'g', ...attrs }, form);
    return [form.checkValidity(), el.validate().valid, el.validate({ required: true }).valid];
  }));
  assert.deepEqual(r, [[true, true, false], [true, true, false], [false, false, false]]);
});

test('붙여넣은 이미지 이름은 사용자 PC 시각', async () => {
  const r = await page.evaluate(() => {
    const el = make({ multiple: '' });
    el.shadowRoot.querySelector('.drop-row').focus();
    const dt = new DataTransfer();
    dt.items.add(file('image.png', 'x', 'image/png'));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, composed: true, cancelable: true }));
    const m = el.getFiles()[0].name.match(/_(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)\.png$/).slice(1).map(Number);
    return Math.abs(Date.now() - new Date(m[0], m[1] - 1, ...m.slice(2)).getTime());
  });
  assert.ok(r < 10_000, `${r}ms 차이`);
});

test('여러 파일을 올려도 한 그룹으로 묶이고 결과를 돌려줌', async () => {
  const r = await page.evaluate(async () => {
    const el = make({ multiple: '', action: '/upload' });
    el.addFiles([1, 2, 3, 4, 5].map((n) => file(`${n}.txt`)));
    const { groupId, files } = await el.upload();
    return [groupId, files.every((f) => f.status === 'success' && f.groupId === 'G1'), el.getOrder().length];
  });
  assert.deepEqual(r, ['G1', true, 5]);
});
