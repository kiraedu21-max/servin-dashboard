/*
 * Service Worker de SERVIN.
 * Estrategia "network-first": siempre intenta traer la versión más reciente
 * desde internet (para que todos vean los datos en tiempo real y las
 * actualizaciones del sitio). Solo usa la copia guardada si no hay conexión,
 * de modo que la app pueda al menos abrir estando sin internet.
 */
const CACHE = 'servin-cache-v1';

self.addEventListener('install', (e) => {
    self.skipWaiting(); // activa la versión nueva de inmediato
});

self.addEventListener('activate', (e) => {
    e.waitUntil((async () => {
        // borra cachés viejas de versiones anteriores
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET') return; // no interferir con escrituras (Firebase, etc.)
    e.respondWith((async () => {
        try {
            const res = await fetch(req);
            // guarda copia solo de recursos del mismo sitio (no de Firebase/CDN)
            try {
                if (new URL(req.url).origin === self.location.origin) {
                    const cache = await caches.open(CACHE);
                    cache.put(req, res.clone());
                }
            } catch (_) {}
            return res;
        } catch (err) {
            const cached = await caches.match(req);
            if (cached) return cached;
            throw err;
        }
    })());
});
