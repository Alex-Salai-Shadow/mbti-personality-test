// ===== SERVICE WORKER ДЛЯ ОФЛАЙН-РЕЖИМА =====
const CACHE_NAME = 'mbti-test-v2';
const OFFLINE_URL = '/offline.html';

// Все файлы, которые нужно кэшировать
const CACHE_FILES = [
    '/',
    '/index.html',
    '/offline.html',
    '/style.css',
    '/script.js',
    '/questions.js',
    '/manifest.json',
    '/sw.js',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

// ===== УСТАНОВКА =====
self.addEventListener('install', event => {
    console.log('[SW] Установка...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Кэширование файлов');
                return cache.addAll(CACHE_FILES);
            })
            .then(() => {
                console.log('[SW] Установка завершена');
                return self.skipWaiting();
            })
            .catch(error => {
                console.error('[SW] Ошибка кэширования:', error);
            })
    );
});

// ===== АКТИВАЦИЯ =====
self.addEventListener('activate', event => {
    console.log('[SW] Активация...');
    
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[SW] Удаление старого кэша:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('[SW] Активация завершена');
            return self.clients.claim();
        })
    );
});

// ===== ПЕРЕХВАТ ЗАПРОСОВ (ОФЛАЙН-РЕЖИМ) =====
self.addEventListener('fetch', event => {
    // Пропускаем запросы к вебхукам и аналитике
    if (event.request.url.includes('make.com') ||
        event.request.url.includes('hook.eu2') ||
        event.request.url.includes('googleapis')) {
        return;
    }
    
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                // Если файл есть в кэше — отдаём его
                if (cachedResponse) {
                    return cachedResponse;
                }
                
                // Если нет — пробуем загрузить из сети
                return fetch(event.request)
                    .then(networkResponse => {
                        // Сохраняем в кэш для следующих раз
                        if (networkResponse && networkResponse.status === 200) {
                            const responseToCache = networkResponse.clone();
                            caches.open(CACHE_NAME)
                                .then(cache => {
                                    cache.put(event.request, responseToCache);
                                });
                        }
                        return networkResponse;
                    })
                    .catch(() => {
                        // Если сеть недоступна и файла нет в кэше
                        if (event.request.mode === 'navigate') {
                            return caches.match(OFFLINE_URL);
                        }
                        return new Response('Файл недоступен офлайн', {
                            status: 503,
                            statusText: 'Service Unavailable'
                        });
                    });
            })
    );
});

// ===== ФОНОВАЯ СИНХРОНИЗАЦИЯ =====
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
