// 시험용 서버 + 브라우저. 설치된 크롬(없으면 엣지)을 그대로 씀
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const SRC = new URL('../src/file-upload.js', import.meta.url);
const ROOT = fileURLToPath(new URL('..', import.meta.url));

// React·Vue 래퍼 시험용 화면. 바깥에서 window.setProps(...) 로 prop 을 바꿈
const ENTRY = {
  react: `
    import { createElement, createRef } from 'react';
    import { createRoot } from 'react-dom/client';
    import { flushSync } from 'react-dom';
    import { FileUpload } from './src/react.js';
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    window.ref = createRef();
    window.setProps = (p) => flushSync(() => root.render(createElement(FileUpload, { ref: window.ref, ...p })));`,
  vue: `
    import { createApp, h, nextTick, ref, shallowRef } from 'vue';
    import { FileUpload } from './src/vue.js';
    const props = shallowRef({});
    window.ref = ref(null);
    createApp({ render: () => h(FileUpload, { ref: window.ref, ...props.value }) }).mount(document.body.appendChild(document.createElement('div')));
    window.setProps = (p) => { props.value = p; return nextTick(); };`,
};

export async function start() {
  const send = (res, status, type, body) => { res.writeHead(status, { 'Content-Type': type }); res.end(body); };
  let seq = 0;
  const server = createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://x');
    if (pathname === '/') return send(res, 200, 'text/html; charset=utf-8', '<!doctype html><meta charset="utf-8"><body></body>');
    if (pathname === '/file-upload.js') return send(res, 200, 'text/javascript', await readFile(SRC));
    if (ENTRY[pathname.slice(1)]) {
      const out = await build({
        stdin: { contents: ENTRY[pathname.slice(1)], resolveDir: ROOT }, bundle: true, write: false, format: 'esm',
        define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'error',
      });
      return send(res, 200, 'text/javascript', out.outputFiles[0].text);
    }
    // /upload?status=400&body=...&delay=ms
    if (pathname === '/upload') {
      for await (const _ of req); // 다 받은 뒤 응답
      await new Promise((r) => setTimeout(r, Number(searchParams.get('delay')) || 0));
      seq += 1;
      return send(res, Number(searchParams.get('status')) || 200, 'application/json',
        searchParams.get('body') ?? JSON.stringify({ id: `F${seq}`, groupId: 'G1', auth: req.headers.authorization ?? null }));
    }
    return send(res, 404, 'text/plain', '');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;

  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ channel: 'msedge' }));
  const context = await browser.newContext({ timezoneId: 'Asia/Seoul' });

  return {
    async page(script = 'file-upload.js') {
      const page = await context.newPage();
      await page.goto(url);
      await page.addScriptTag({ type: 'module', url: `/${script}` });
      await page.waitForFunction(() => customElements.get('file-upload'));
      await page.evaluate(() => {
        window.make = (attrs = {}, parent = document.body) => {
          const el = document.createElement('file-upload');
          Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
          parent.append(el);
          return el;
        };
        window.file = (name, body = 'x', type = '') => new File([body], name, { type });
        window.states = (el) => el.getFiles().map((f) => `${f.name}:${f.status}`);
        window.removedIds = (el) => el.getRemovedExisting().map((f) => f.serverId);
        window.OLD = { id: 'OLD', name: 'old.pdf', size: 5 };
      });
      return page;
    },
    async stop() {
      await browser.close();
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    },
  };
}
