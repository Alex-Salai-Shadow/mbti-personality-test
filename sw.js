// ===== SERVICE WORKER ДЛЯ ОФЛАЙН-РЕЖИМА =====
const CACHE_NAME = 'personality-test-v1.0';
const OFFLINE_URL = 'offline.html';

// Файлы для кэширования при установке
const CACHE_FILES = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './questions.js',
    './offline.html',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

// ===== УСТАНОВКА SERVICE WORKER =====
self.addEventListener('install', event => {
    console.log('[Service Worker] Установка');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[Service Worker] Кэширование файлов');
                return cache.addAll(CACHE_FILES);
            })
            .then(() => {
                console.log('[Service Worker] Установка завершена');
                return self.skipWaiting();
            })
    );
});

// ===== АКТИВАЦИЯ =====
self.addEventListener('activate', event => {
    console.log('[Service Worker] Активация');
    
    // Удаляем старые кэши
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Удаление старого кэша:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('[Service Worker] Активация завершена');
            return self.clients.claim();
        })
    );
});

// ===== ПЕРЕХВАТ СЕТЕВЫХ ЗАПРОСОВ =====
self.addEventListener('fetch', event => {
    // Пропускаем запросы к Make (Integromat) и другим API
    if (event.request.url.includes('make.com') || 
        event.request.url.includes('integrator') ||
        event.request.url.includes('googleapis.com') ||
        event.request.url.includes('googlesheets')) {
        return;
    }
    
    // Для навигационных запросов пробуем сеть, потом кэш
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .catch(() => {
                    return caches.match(OFFLINE_URL);
                })
        );
        return;
    }
    
    // Для остальных запросов: кэш, потом сеть
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) {
                    return response;
                }
                
                return fetch(event.request)
                    .then(response => {
                        if (response && response.status === 200) {
                            const responseToCache = response.clone();
                            caches.open(CACHE_NAME)
                                .then(cache => {
                                    cache.put(event.request, responseToCache);
                                });
                        }
                        return response;
                    })
                    .catch(error => {
                        console.log('[Service Worker] Ошибка загрузки:', error);
                        return null;
                    });
            })
    );
});

// ===== СИНХРОНИЗАЦИЯ ПРИ ПОЯВЛЕНИИ ИНТЕРНЕТА =====
self.addEventListener('sync', event => {
    if (event.tag === 'sync-results') {
        console.log('[Service Worker] Синхронизация результатов');
        event.waitUntil(syncResults());
    }
});

// Функция синхронизации результатов
function syncResults() {
    return Promise.resolve();
}

// ===== ФОНОВАЯ СИНХРОНИЗАЦИЯ =====
self.addEventListener('periodicsync', event => {
    if (event.tag === 'update-cache') {
        console.log('[Service Worker] Фоновая синхронизация кэша');
        event.waitUntil(updateCache());
    }
});

// Обновление кэша
function updateCache() {
    return caches.open(CACHE_NAME)
        .then(cache => {
            return Promise.all(
                CACHE_FILES.map(url => {
                    return fetch(url)
                        .then(response => {
                            if (response.ok) {
                                return cache.put(url, response);
                            }
                        })
                        .catch(error => {
                            console.log(`[Service Worker] Не удалось обновить ${url}:`, error);
                        });
                })
            );
        });
}

// ===== ПРИЕМ СООБЩЕНИЙ ОТ ОСНОВНОЙ СТРАНИЦЫ =====
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SAVE_RESULTS') {
        console.log('[Service Worker] Получены результаты для сохранения');
    }
});