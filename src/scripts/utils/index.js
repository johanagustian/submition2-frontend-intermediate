export function isServiceWorkerAvailable() {
  return "serviceWorker" in navigator && 
         (window.location.protocol === 'http:' || 
          window.location.protocol === 'https:' ||
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1');
}

export const registerServiceWorker = async () => {
  if (!isServiceWorkerAvailable()) {
    console.warn("Service Worker tidak didukung di lingkungan ini");
    return null;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
      console.log('Old Service Worker unregistered');
    }
    
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.log('All caches cleared');
      } catch (cacheError) {
        console.warn('Failed to clear caches:', cacheError);
      }
    }
r
    const swUrl = '/sw.bundle.js';
    
    const registrationPromise = navigator.serviceWorker.register(swUrl, {
      scope: '/',
      updateViaCache: 'none'
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Service Worker registration timeout')), 5000);
    });

    const registration = await Promise.race([registrationPromise, timeoutPromise]);
    
    console.log('✅ Service Worker registered successfully:', registration.scope);

    if (registration.waiting) {
      console.log('Service Worker is waiting');
    }
    
    if (registration.active) {
      console.log('Service Worker is active');
    }

    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      console.log('🔄 New Service Worker found:', newWorker.state);
      
      newWorker.addEventListener('statechange', () => {
        console.log(`🔄 Service Worker state: ${newWorker.state}`);
        
        if (newWorker.state === 'installed') {
          if (navigator.serviceWorker.controller) {
            console.log('🔄 New content available!');
          } else {
            console.log('🔄 Content is cached for offline use.');
          }
        }
      });
    });

    if (registration.active) {
      console.log('🎉 Service Worker is ready!');
    } else if (registration.installing) {
      await new Promise(resolve => {
        registration.installing.addEventListener('statechange', () => {
          if (registration.installing.state === 'activated') {
            resolve();
          }
        });
      });
    }

    return registration;
  } catch (error) {
    console.error("Service Worker registration failed:", error);
    
    try {
      
      const fallbackRegistration = await navigator.serviceWorker.register('/sw.bundle.js', {
        scope: './',
      });
      
      return fallbackRegistration;
    } catch (fallbackError) {
      console.error('❌ All registration attempts failed:', fallbackError);
      
      console.log('🔄 Creating inline Service Worker as last resort...');
      try {
        const inlineSW = `
          self.addEventListener('install', (e) => {
            console.log('[Inline SW] Installing...');
            self.skipWaiting();
          });
          self.addEventListener('activate', (e) => {
            console.log('[Inline SW] Activating...');
            e.waitUntil(clients.claim());
          });
          self.addEventListener('fetch', (e) => {
            // Network-first strategy
            e.respondWith(fetch(e.request).catch(() => {
              return caches.match(e.request).then(response => {
                return response || new Response('Offline', { status: 503 });
              });
            }));
          });
        `;
        
        const blob = new Blob([inlineSW], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        const inlineRegistration = await navigator.serviceWorker.register(url, { scope: './' });
        URL.revokeObjectURL(url);
        
        console.log('✅ Inline Service Worker registered');
        return inlineRegistration;
      } catch (inlineError) {
        console.error('❌ Even inline Service Worker failed:', inlineError);
      }
    }
    
    return null;
  }
};

export function sleep(time = 1000) {
  return new Promise((resolve) => setTimeout(resolve, time));
}

export function showFormattedDate(date, locale = "en-US", options = {}) {
  return new Date(date).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...options,
  });
}

export function setupSkipToContent(element, mainContent) {
  element.addEventListener("click", () => mainContent.focus());
}

export function transitionHelper({ skipTransition = false, updateDOM }) {
  if (skipTransition || !document.startViewTransition) {
    const updateCallbackDone = Promise.resolve(updateDOM()).then(
      () => undefined
    );

    return {
      ready: Promise.reject(Error("View transitions unsupported")),
      updateCallbackDone,
      finished: updateCallbackDone,
    };
  }

  return document.startViewTransition(updateDOM);
}

export async function createCarousel(containerElement, options = {}) {
  const { tns } = await import("tiny-slider");

  return tns({
    container: containerElement,
    mouseDrag: true,
    swipeAngle: false,
    speed: 600,

    nav: true,
    navPosition: "bottom",

    autoplay: false,
    controls: false,

    ...options,
  });
}

export function convertBlobToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

export function convertBase64ToBlob(
  base64Data,
  contentType = "",
  sliceSize = 512
) {
  
  const base64Parts = base64Data.split(",");
  const rawBase64 = base64Parts.length > 1 ? base64Parts[1] : base64Data;
  const mimeType =
    base64Parts.length > 1
      ? base64Parts[0].split(":")[1].split(";")[0]
      : contentType;

  const byteCharacters = atob(rawBase64);
  const byteArrays = [];

  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
    const slice = byteCharacters.slice(offset, offset + sliceSize);

    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i++) {
      byteNumbers[i] = slice.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    byteArrays.push(byteArray);
  }

  return new Blob(byteArrays, { type: mimeType });
}

export function convertBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
