// Executes shipped SW with simulated browser lifecycle/cache; integrity verified using Node crypto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve(process.env.BRIKS_ROOT || '.'),
  code = readFileSync(root + '/sw.js', 'utf8');
const scope = 'https://briks.test/briks/',
  version = JSON.parse(code.match(/^const VERSION = (.*);$/m)[1]),
  revision = JSON.parse(code.match(/^const REVISION = (.*);$/m)[1]),
  name = 'briks-v' + version + '+' + revision + '@' + scope;
function setup({ shortDeadline = false } = {}) {
  const handlers = new Map(),
    data = new Map(),
    messages = [];
  let windows = [],
    claimed = false,
    skip = false,
    bad = '',
    failPut = false,
    hangOpen = false;
  const key = (x) => (typeof x === 'string' ? new URL(x, scope).href : x.url);
  class R {
    constructor(url, opts = {}) {
      this.url = key(String(url));
      this.integrity = opts.integrity;
      this.method = 'GET';
      this.mode = 'same-origin';
    }
  }
  const fetch = async (req) => {
    let rel =
        new URL(key(req)).pathname.slice('/briks/'.length) || 'index.html',
      body;
    try {
      body = readFileSync(resolve(root, rel));
    } catch {
      return new Response('', { status: 404 });
    }
    if (rel === bad) body = Buffer.from('wrong version');
    if (
      req.integrity &&
      req.integrity !==
        'sha256-' + createHash('sha256').update(body).digest('base64')
    )
      throw Error('integrity');
    return new Response(body);
  };
  const caches = {
    open: async (n) => {
      if (hangOpen) return new Promise(() => {});
      if (!data.has(n)) data.set(n, new Map());
      const c = data.get(n);
      return {
        addAll: async (reqs) => {
          const items = await Promise.all(
            reqs.map(async (r) => [key(r), await fetch(r)]),
          );
          if (items.some(([, v]) => !v.ok)) throw Error('precache');
          for (const [k, v] of items) c.set(k, v);
        },
        match: async (r) => c.get(key(r))?.clone(),
        put: async (r, v) => {
          if (failPut) throw Error('quota');
          c.set(key(r), v.clone());
        },
      };
    },
    keys: async () => [...data.keys()],
    delete: async (k) => data.delete(k),
  };
  const self = {
    addEventListener: (type, fn) => handlers.set(type, fn),
    skipWaiting: async () => {
      skip = true;
    },
    clients: {
      claim: async () => {
        claimed = true;
      },
      matchAll: async () => windows,
    },
    location: { origin: 'https://briks.test' },
    registration: { scope },
  };
  vm.runInNewContext(code, {
    self,
    caches,
    Request: R,
    fetch,
    URL,
    Promise,
    AbortController,
    setTimeout: shortDeadline
      ? (fn, ms) => setTimeout(fn, ms === 90000 ? 20 : ms)
      : setTimeout,
    clearTimeout,
    console: { warn() {} },
  });
  async function event(type, props = {}) {
    let promise;
    handlers.get(type)({
      ...props,
      waitUntil: (p) => (promise = p),
      respondWith: (p) => (promise = p),
    });
    return promise;
  }
  return {
    event,
    caches,
    data,
    messages,
    windows: (v) => (windows = v),
    bad: (v) => (bad = v),
    hang: (v) => (hangOpen = v),
    quota: () => (failPut = true),
    skip: () => skip,
    claimed: () => claimed,
    key,
  };
}
const refresh = (x) =>
  x.event('message', {
    data: { type: 'BRIKS_REFRESH' },
    ports: [{ postMessage: (m) => x.messages.push(m.ok) }],
  });
test('SW: install precaches verified release, does not force takeover, activates within scope', async () => {
  const x = setup();
  await x.caches.open('briks-v1.9.0 RC1@' + scope);
  await x.caches.open('briks-v1.8.0');
  await x.caches.open('briks-v1.9.0 RC1@https://briks.test/other/');
  await x.caches.open('other-app');
  await x.event('install');
  assert.equal(x.skip(), false);
  assert.equal(x.claimed(), false);
  await x.event('activate');
  assert.ok(x.claimed());
  assert.ok(x.data.has('other-app'));
  assert.ok(x.data.has('briks-v1.8.0'));
  assert.ok(x.data.has('briks-v1.9.0 RC1@https://briks.test/other/'));
  assert.ok(!x.data.has('briks-v1.9.0 RC1@' + scope));
  const c = x.data.get(name);
  assert.ok(c.has(x.key('./css/tokens.css')));
  assert.ok(!c.has(x.key('./assets/share.jpg')));
  assert.ok(c.size > 100);
  const res = await x.event('fetch', {
    request: { url: x.key('./?x=1'), method: 'GET', mode: 'navigate' },
  });
  assert.ok((await res.text()).includes('V.' + version));
});
test('SW: rejects mixed assets and preserves old bytes on refresh; failed install remains empty', async () => {
  const x = setup();
  x.bad('js/main.js');
  await assert.rejects(x.event('install'));
  assert.equal(x.data.get(name).size, 0);
  x.bad('');
  await x.event('install');
  await refresh(x);
  assert.deepEqual(x.messages, [true]);
  const before = [...x.data.get(name)].map(([k, v]) => [k, v]);
  x.bad('js/main.js');
  await refresh(x);
  assert.deepEqual(x.messages, [true, false]);
  assert.deepEqual([...x.data.get(name)], before);
});
test('SW: optional image fetched on demand; quota error does not block response; arbitrary local URL bypasses', async () => {
  const x = setup();
  await x.event('install');
  x.quota();
  const res = await x.event('fetch', {
    request: {
      url: x.key('./assets/share.jpg'),
      method: 'GET',
      mode: 'same-origin',
    },
  });
  assert.equal(res.status, 200);
  assert.equal(x.data.get(name + ':optional').size, 0);
  assert.equal(
    await x.event('fetch', {
      request: { url: x.key('./foo'), method: 'GET', mode: 'same-origin' },
    }),
    undefined,
  );
});
test('SW: missing required resource does not accept wrong server bytes', async () => {
  const x = setup();
  await x.event('install');
  x.data.get(name).delete(x.key('./js/main.js'));
  x.bad('js/main.js');
  await assert.rejects(
    x.event('fetch', {
      request: {
        url: x.key('./js/main.js'),
        method: 'GET',
        mode: 'same-origin',
      },
    }),
  );
});

test('SW: stalled cache operation times out and a subsequent repair can succeed', async () => {
  const x = setup({ shortDeadline: true });
  x.hang(true);
  await refresh(x);
  assert.deepEqual(x.messages, [false]);
  x.hang(false);
  await refresh(x);
  assert.deepEqual(x.messages, [false, true]);
  assert.ok(x.data.get(name).size > 100);
});

test('SW: 1.9.6 stays installed until activation, then verified new HUD art and tips are available offline', async () => {
  const x = setup();
  const old = 'briks-v1.9.6@' + scope;
  await x.caches.open(old);
  await x.event('install');
  assert.ok(x.data.has(old));
  for (const path of [
    './js/render/atlas.js',
    './js/render/power-art.js',
    './js/ui/tips.js',
  ])
    assert.ok(x.data.get(name).has(x.key(path)));
  assert.equal(x.skip(), false);
  await x.event('activate');
  assert.ok(!x.data.has(old));
  const response = await x.event('fetch', {
    request: {
      url: x.key('./js/render/atlas.js'),
      method: 'GET',
      mode: 'same-origin',
    },
  });
  assert.equal(
    await response.text(),
    readFileSync(root + '/js/render/atlas.js', 'utf8'),
  );
});

test('SW: activation is explicit and refused when two BRIKS windows exist', async () => {
  const x = setup();
  await x.event('install');
  const first = { id: 'a', url: scope },
    second = { id: 'b', url: scope + 'index.html' };
  x.windows([first, second]);
  let reply;
  await x.event('message', {
    source: first,
    data: { type: 'BRIKS_ACTIVATE', expiresAt: Date.now() + 10000 },
    ports: [{ postMessage: (r) => (reply = r) }],
  });
  assert.equal(reply.ok, false);
  assert.equal(reply.code, 'OTHER_WINDOWS');
  assert.equal(x.skip(), false);
  x.windows([first, { id: 'other', url: 'https://briks.test/other/' }]);
  await x.event('message', {
    source: first,
    data: { type: 'BRIKS_ACTIVATE', expiresAt: Date.now() + 10000 },
    ports: [{ postMessage: (r) => (reply = r) }],
  });
  assert.equal(reply.ok, true);
  assert.equal(x.skip(), true);
});
test('SW: stale requests and wrong client cannot force activation', async () => {
  const x = setup();
  const first = { id: 'a', url: scope };
  x.windows([first]);
  let reply;
  const send = (source, expiresAt) =>
    x.event('message', {
      source,
      data: { type: 'BRIKS_ACTIVATE', expiresAt },
      ports: [{ postMessage: (r) => (reply = r) }],
    });
  await send(first, Date.now() - 1);
  assert.equal(reply.code, 'EXPIRED');
  await send({ id: 'b' }, Date.now() + 1000);
  assert.equal(reply.code, 'OTHER_WINDOWS');
  assert.equal(x.skip(), false);
});
