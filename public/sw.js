// v3: deixa de guardar dados (Supabase, /api, RSC) e páginas logadas.
// A versão anterior servia respostas antigas depois de salvar e guardava
// dados financeiros no aparelho. Trocar a versão apaga o cache antigo.
const CACHE_VERSION = 'peladeiropro-v5';

// Só arquivos públicos: nada que dependa de login.
const APP_SHELL = [
  '/manifest.json',
  '/logo.svg',
  '/logo-white.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

const OFFLINE_PAGE = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll([...APP_SHELL, OFFLINE_PAGE]))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_VERSION).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

const STATIC_ASSET = /\.(css|js|png|jpg|jpeg|gif|svg|ico|webp|woff2?|ttf|eot)$/;

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Outros domínios (Supabase etc.) vão direto para a rede, sem cache.
  if (url.origin !== self.location.origin) return;
  // Dados do app: sempre da rede.
  if (url.pathname.startsWith('/api/')) return;
  if (url.searchParams.has('_rsc') || request.headers.get('RSC')) return;

  // Páginas: sempre da rede; sem conexão, mostra a página offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_PAGE)));
    return;
  }

  // Arquivos estáticos: cache primeiro (os de /_next/static mudam de nome a cada versão).
  if (STATIC_ASSET.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
});

// Push notification handler
self.addEventListener('push', function(event) {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'PeladeiroPro';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: data.url || '/dashboard' },
    vibrate: [200, 100, 200],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click handler
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  const targetUrl = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : '/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Focus existing window if open
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
