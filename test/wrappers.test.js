import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { start } from './helper.js';

let env;
before(async () => { env = await start(); });
after(() => env?.stop());

for (const name of ['react', 'vue']) {
  describe(name, () => {
    test('headers 를 비우면 토큰이 남지 않고, prop 으로 안 준 값은 건드리지 않음', async () => {
      const page = await env.page(name);
      const r = await page.evaluate(async () => {
        const el = () => (window.ref.current ?? window.ref.value).element;
        const base = { action: '/upload', multiple: true };
        const mapper = (res) => ({ serverId: res.id, groupId: res.groupId });
        await setProps({ ...base, headers: { Authorization: 'Bearer A' } });
        await new Promise((ok) => setTimeout(ok, 50));
        el().responseIdMapper = mapper; // 화면이 직접 넣은 값
        const withToken = { ...el().headers };
        await setProps(base);
        await new Promise((ok) => setTimeout(ok, 50));
        el().addFiles([file('a.txt')]);
        const { files } = await el().upload();
        return { withToken, after: el().headers, sent: files[0].response.auth, kept: el().responseIdMapper === mapper };
      });
      assert.deepEqual(r, { withToken: { Authorization: 'Bearer A' }, after: {}, sent: null, kept: true });
      await page.close();
    });

    test('upload 옵션, markSaved, clear, responseTimeout 을 넘겨 줌', async () => {
      const page = await env.page(name);
      const r = await page.evaluate(async () => {
        const handle = () => window.ref.current ?? window.ref.value;
        await setProps({ action: '/upload', multiple: true, responseTimeout: 7 });
        handle().addFiles([file('a.txt'), file('b.txt')]);
        let calls = 0;
        await handle().upload({ only: [handle().getFiles()[0].id], onProgress: () => { calls += 1; } });
        const uploaded = states(handle());
        handle().markSaved();
        const saved = states(handle());
        handle().clear({ keepGroupId: true });
        const kept = handle().getGroupId();
        handle().clear();
        return { called: calls > 0, uploaded, saved, kept, cleared: handle().getGroupId(), timeout: handle().element.responseTimeout };
      });
      assert.deepEqual(r, {
        called: true, uploaded: ['a.txt:success', 'b.txt:pending'], saved: ['a.txt:existing', 'b.txt:pending'],
        kept: 'G1', cleared: null, timeout: 7,
      });
      await page.close();
    });
  });
}
