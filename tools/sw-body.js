const urls = new Map(APP.map(path => [new URL(path, self.registration.scope).href, path]));
const shell = new URL('./index.html', self.registration.scope).href;
function releaseRequest(path, signal) {
    return new Request(new URL(path, self.registration.scope), { cache: 'reload', integrity: INTEGRITY[path], signal });
}
// Cache.addAll is atomic; SRI rejects any asset from an incomplete/mixed deployment.
async function populate() {
    const controller = new AbortController();
    let timer;
    const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('BRIKS cache timeout')); }, 90000);
    });
    try {
        await Promise.race([(async () => {
            const cache = await caches.open(CACHE);
            if (controller.signal.aborted) throw new Error('BRIKS cache timeout');
            await cache.addAll(APP.map(path => releaseRequest(path, controller.signal)));
        })(), deadline]);
    } finally { clearTimeout(timer); }

}
// Let the previous worker finish serving its existing clients. Never force takeover.
self.addEventListener('install', e => e.waitUntil(populate()));
self.addEventListener('activate', e => e.waitUntil((async () => {
    const suffix = '@' + self.registration.scope;
    const names = await caches.keys();
    await Promise.all(names.filter(k => k.startsWith('briks-v') && (k.endsWith(suffix) || k.endsWith(suffix + ':optional')) && k !== CACHE && k !== OPTIONAL).map(k => caches.delete(k)));
    await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
    const r = e.request, u = new URL(r.url);
    if (r.method !== 'GET') return;
    const local = u.origin === self.location.origin && u.pathname.startsWith(new URL(self.registration.scope).pathname);
    const cdn = u.origin === 'https://cdn.jsdelivr.net' && u.pathname.startsWith('/npm/three@0.170.0/');
    const font = (u.origin === 'https://fonts.googleapis.com' && u.pathname === '/css2' && u.searchParams.get('family')?.startsWith('Stack Sans Notch:')) || (u.origin === 'https://fonts.gstatic.com' && u.pathname.startsWith('/s/stacksansnotch/'));
    if (!local && !cdn && !font) return;
    // Navigation shell and exact release assets are isolated from opportunistic resources.
    const path = r.mode === 'navigate' && local ? './index.html' : urls.get(u.origin + u.pathname);
    if (path) {
        e.respondWith((async () => {
            const cache = await caches.open(CACHE), key = path === './index.html' ? shell : new URL(path, self.registration.scope).href;
            const hit = await cache.match(key);
            if (hit) return hit;
            const res = await fetch(releaseRequest(path));
            if (res.ok) await cache.put(key, res.clone());
            return res;
        })());
        return;
    }
    // Never cache arbitrary local URLs. The social image is served on demand.
    if (!cdn && !font && u.href !== new URL('./assets/share.jpg', self.registration.scope).href) return;
    e.respondWith((async () => {
        const cache = await caches.open(OPTIONAL), hit = await cache.match(r);
        if (hit) return hit;
        const res = await fetch(r);
        if (res.ok || res.type === 'opaque') {
            // Optional cache failure must not prevent a successful network response.
            try { await cache.put(r, res.clone()); } catch (err) { console.warn('BRIKS optional cache', err); }
        }
        return res;
    })());
});
let refreshing = null;
self.addEventListener('message', e => {
    if (e.data?.type === 'BRIKS_ACTIVATE' && e.ports[0]) {
        const port = e.ports[0];
        const reply = (ok, code) => { try { port.postMessage({ ok, code }); } catch {} };
        e.waitUntil((async () => {
            try {
                const windows = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
                    .filter(client => client.url.startsWith(self.registration.scope));
                // Never take over another tab, which could be playing with old release assets.
                if (windows.length !== 1 || windows[0].id !== e.source?.id) return reply(false, 'OTHER_WINDOWS');
                if (!Number.isFinite(e.data.expiresAt) || Date.now() >= e.data.expiresAt) return reply(false, 'EXPIRED');
                await self.skipWaiting();
                reply(true);
            } catch { reply(false, 'ACTIVATION_FAILED'); }
        })());
        return;
    }
    if (e.data?.type !== 'BRIKS_REFRESH' || !e.ports[0]) return;
    const port = e.ports[0];
    if (!refreshing) refreshing = populate().finally(() => { refreshing = null; });
    const reply = ok => { try { port.postMessage({ ok }); } catch { /* Requesting page closed its port. */ } };
    e.waitUntil(refreshing.then(() => reply(true), () => reply(false)));
});
