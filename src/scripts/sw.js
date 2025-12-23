self.__WB_MANIFEST;

const CACHE_NAMES = {
  STATIC: 'story-app-static-v3',
  API: 'story-app-api-v3',
  IMAGES: 'story-app-images-v3'
};

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/app.bundle.js',
  '/favicon.png',
  '/app.webmanifest',
  '/images/logo.png',
  '/images/icons/maskable-icon-x192.png'
];

self.addEventListener('install', (event) => {
  console.log('[SW] Installing new version...');
  
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAMES.STATIC)
        .then(cache => {
          console.log('[SW] Caching static assets');
          return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })));
        })
        .catch(error => console.warn('[SW] Cache addAll error:', error)),
      
      self.skipWaiting()
    ])
    .then(() => console.log('[SW] Installation completed'))
  );
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  
  event.waitUntil(
    Promise.all([
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (!Object.values(CACHE_NAMES).includes(cacheName)) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      
      self.clients.claim()
    ])
    .then(() => console.log('[SW] Activation completed'))
  );
});


function parseDicodingNotification(rawText) {
  console.log('[SW] Parsing notification data');
  
  const defaultResult = {
    title: 'Dicoding Story App',
    body: 'Ada story baru di aplikasi!',
    storyId: null,
    isFromServer: false
  };
  
  if (!rawText || typeof rawText !== 'string') {
    return defaultResult;
  }
  
  const lines = rawText.trim().split('\n').map(line => line.trim()).filter(line => line);
  
  for (const line of lines) {
    if (line === 'Dicoding Story App') continue;
    
    if (line.startsWith('{') && line.endsWith('}')) {
      try {
        const jsonData = JSON.parse(line);
        console.log('[SW] Successfully parsed JSON:', jsonData);
        return extractNotificationData(jsonData);
      } catch (error) {
        console.warn('[SW] Failed to parse JSON:', error);
      }
    }
  }
  
  const storyIdMatch = rawText.match(/story-[a-zA-Z0-9_-]+/);
  if (storyIdMatch) {
    defaultResult.storyId = storyIdMatch[0];
    defaultResult.body = `Story baru dengan ID: ${storyIdMatch[0]}`;
  }
  
  return defaultResult;
}

function extractNotificationData(jsonData) {
  const result = {
    title: 'Dicoding Story App',
    body: 'Story baru telah dibuat',
    storyId: null,
    isFromServer: true
  };
  
  if (jsonData.title) {
    result.title = jsonData.title;
  }
  
  if (jsonData.options && jsonData.options.body) {
    let body = jsonData.options.body;
    
    body = cleanNotificationBody(body);
    result.body = body;
  }
  
  if (jsonData.options && jsonData.options.data && jsonData.options.data.id) {
    result.storyId = jsonData.options.data.id;
  } else if (jsonData.storyId) {
    result.storyId = jsonData.storyId;
  } else if (jsonData.id) {
    result.storyId = jsonData.id;
  }
  
  return result;
}

function cleanNotificationBody(body) {
  if (!body) return 'Story baru telah dibuat';
  
  const prefixes = [
    'Anda telah membuat story baru dengan deskripsi:',
    'Story dengan deskripsi:',
    'Deskripsi:',
    'Anda membuat story:'
  ];
  
  let cleaned = body;
  prefixes.forEach(prefix => {
    if (cleaned.toLowerCase().startsWith(prefix.toLowerCase())) {
      cleaned = cleaned.substring(prefix.length).trim();
    }
  });

  cleaned = cleaned.trim();
  if (cleaned.length > 100) {
    cleaned = cleaned.substring(0, 97) + '...';
  }
  
  if (cleaned.length > 0 && cleaned.length <= 100) {
    cleaned = `"${cleaned}"`;
  }
  
  return cleaned;
}

self.addEventListener('push', (event) => {
  console.log('[SW] 📬 Push notification received');
  
  if (!event.data) {
    console.log('[SW] No data in push event');
    return;
  }
  
  const rawText = event.data.text();
  console.log('[SW] Raw push data:', rawText);
  
  const notificationData = parseDicodingNotification(rawText);
  
  console.log('[SW] Processed notification data:', notificationData);
  
  const title = notificationData.title;
  const body = notificationData.body;
  const data = {
    url: self.location.origin,
    timestamp: Date.now(),
    storyId: notificationData.storyId,
    source: 'dicoding-server'
  };

  event.waitUntil(
    self.registration.showNotification(title, {
      body: body,
      icon: '/favicon.png',
      badge: '/favicon.png',
      vibrate: [200, 100, 200],
      data: data,
      actions: [
        {
          action: 'view-story',
          title: 'Lihat',
        },
        {
          action: 'dismiss',
          title: 'Tutup'
        }
      ],
      requireInteraction: true,
      tag: `story-${notificationData.storyId || Date.now()}`,
      timestamp: Date.now(),
      silent: false
    })
    .then(() => console.log('[SW] ✅ Notification displayed'))
    .catch(error => console.error('[SW] ❌ Failed to show notification:', error))
  );
});

self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.action);
  
  event.notification.close();
  
  const notificationData = event.notification.data || {};
  
  let targetUrl = notificationData.url || self.location.origin;
  
  if (event.action === 'view-story' && notificationData.storyId) {
    targetUrl = `${self.location.origin}/#/stories/${notificationData.storyId}`;
  } else if (event.action === 'view-story') {
    targetUrl = `${self.location.origin}/#/`;
  }
  
  if (event.action === 'dismiss') {
    console.log('[SW] Notification dismissed');
    return;
  }
  
  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    })
    .then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          console.log('[SW] Focusing existing client');
          return client.focus()
            .then(() => {
              if (client.url !== targetUrl) {
                return client.navigate(targetUrl);
              }
            });
        }
      }
      
      if (self.clients.openWindow) {
        console.log('[SW] Opening new window:', targetUrl);
        return self.clients.openWindow(targetUrl);
      }
    })
    .catch(error => console.error('[SW] Error handling click:', error))
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  if (event.request.method !== 'GET' || url.protocol === 'chrome-extension:') {
    return;
  }
  
  if (url.href.includes('story-api.dicoding.dev')) {
    event.respondWith(handleApiRequest(event.request));
    return;
  }
  
  event.respondWith(handleStaticRequest(event.request));
});

async function handleApiRequest(request) {
  const cache = await caches.open(CACHE_NAMES.API);
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse && networkResponse.ok) {
      const clone = networkResponse.clone();
      cache.put(request, clone);
      return networkResponse;
    }
    
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      console.log('[SW] Serving API from cache (network failed)');
      return cachedResponse;
    }
    
    return networkResponse; 
    
  } catch (error) {
    console.log('[SW] Network error, trying cache:', error);
    
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      console.log('[SW] Serving API from cache (network error)');
      return cachedResponse;
    }
    
    return new Response(
      JSON.stringify({ error: 'offline', message: 'Anda sedang offline' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

async function handleStaticRequest(request) {
  const cache = await caches.open(CACHE_NAMES.STATIC);
  
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse && networkResponse.ok) {
      const clone = networkResponse.clone();
      cache.put(request, clone);
    }
    
    return networkResponse;
    
  } catch (error) {
    console.log('[SW] Network failed for static asset:', error);
    
    if (request.headers.get('accept')?.includes('text/html')) {
      return cache.match('/index.html');
    }
    
    if (request.destination === 'image') {
      return cache.match('/favicon.png');
    }
    
    return new Response('Offline', { 
      status: 503, 
      statusText: 'Service Unavailable' 
    });
  }
}

self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);
  
  if (!event.data) return;
  
  switch (event.data.type) {
    case 'CACHE_IMAGE':
      handleCacheImage(event.data.url);
      break;
      
    case 'GET_CACHE_STATUS':
      handleGetCacheStatus(event);
      break;

    case 'LOCAL_NOTIFICATION':
      showLocalFormattedNotification(event.data);
      break;
  }
});

async function handleCacheImage(imageUrl) {
  try {
    const cache = await caches.open(CACHE_NAMES.IMAGES);
    const cached = await cache.match(imageUrl);
    
    if (!cached) {
      await cache.add(imageUrl);
      console.log('[SW] Image cached:', imageUrl);
    }
  } catch (error) {
    console.warn('[SW] Failed to cache image:', error);
  }
}

async function handleGetCacheStatus(event) {
  try {
    const cacheNames = await caches.keys();
    const status = {};
    
    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      status[cacheName] = keys.length;
    }
    
    if (event.source) {
      event.source.postMessage({
        type: 'CACHE_STATUS',
        status: status
      });
    }
  } catch (error) {
    console.error('[SW] Error getting cache status:', error);
  }
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-stories') {
    console.log('[SW] Background sync started');
    event.waitUntil(syncPendingStories());
  }
});

async function syncPendingStories() {
  console.log('[SW] Syncing pending stories...');
  
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({
      type: 'SYNC_PENDING_STORIES',
      timestamp: new Date().toISOString()
    });
  });
}

async function showLocalFormattedNotification(payload) {
  const title = payload.title || 'Dicoding Story App';
  const body = payload.body || 'Story berhasil dibuat!';
  const data = payload.data || {};

  await self.registration.showNotification(title, {
    body,
    icon: '/favicon.png',
    badge: '/favicon.png',
    vibrate: [100, 50, 100],
    data: {
      ...data,
      url: self.location.origin,
      source: 'local'
    },
    tag: 'local-story-created',
    requireInteraction: false
  });
}