import "../styles/styles.css";
import "tiny-slider/dist/tiny-slider.css";
import "leaflet/dist/leaflet.css";

import App from "./pages/app";
import Camera from "./utils/camera";
import syncManager from "./utils/sync-manager";

if (window.matchMedia("(display-mode: standalone)").matches) {
  console.log("📱 Running as PWA (standalone)");
  document.documentElement.setAttribute("data-pwa", "true");
}

if (
  window.location.search.includes("source=pwa") ||
  window.matchMedia("(display-mode: standalone)").matches
) {
  if (!window.location.search.includes("source=pwa")) {
    const newUrl = new URL(window.location);
    newUrl.searchParams.set("source", "pwa");
    window.history.replaceState({}, "", newUrl);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const app = new App({
    content: document.getElementById("main-content"),
    drawerButton: document.getElementById("drawer-button"),
    drawerNavigation: document.getElementById("navigation-drawer"),
    skipLinkButton: document.getElementById("skip-link"),
  });

  await app.renderPage();

  if ("serviceWorker" in navigator) {
    try {

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });

      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
      });

      if (registration.waiting) {
        console.log("Service Worker is waiting");
      }

      if (registration.active) {
        console.log("Service Worker is active");
      }
    } catch (error) {
      console.warn("Service Worker registration failed:", error);
    }
  }

  window.addEventListener("hashchange", async () => {
    await app.renderPage();
    Camera.stopAllStreams();
  });

});

document.addEventListener("DOMContentLoaded", () => {
  const cacheImages = () => {
    const images = document.querySelectorAll("img[data-src]");
    images.forEach((img) => {
      const rect = img.getBoundingClientRect();
      if (rect.top < window.innerHeight + 500) {
        const src = img.getAttribute("data-src");
        if (src) {
          img.src = src;
          img.classList.add("loaded");
          img.removeAttribute("data-src");

          if (
            "serviceWorker" in navigator &&
            navigator.serviceWorker.controller
          ) {
            navigator.serviceWorker.controller.postMessage({
              type: "CACHE_IMAGE",
              url: src,
            });
          }
        }
      }
    });
  };

  window.addEventListener("scroll", cacheImages, { passive: true });

  setTimeout(cacheImages, 1000);

  setInterval(cacheImages, 5000);
});

function setupPWAInstall() {
  let deferredPrompt;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;

    const installBtn = document.createElement("button");
    installBtn.id = "pwa-install-btn";
    installBtn.innerHTML = "📱 Install App";
    installBtn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      padding: 12px 24px;
      background: linear-gradient(135deg, #4361ee, #3a0ca3);
      color: white;
      border: none;
      border-radius: 50px;
      font-weight: bold;
      font-size: 14px;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(67, 97, 238, 0.3);
      transition: all 0.3s ease;
    `;

    installBtn.onmouseover = () => {
      installBtn.style.transform = "translateY(-2px)";
      installBtn.style.boxShadow = "0 6px 20px rgba(67, 97, 238, 0.4)";
    };

    installBtn.onmouseout = () => {
      installBtn.style.transform = "translateY(0)";
      installBtn.style.boxShadow = "0 4px 15px rgba(67, 97, 238, 0.3)";
    };

    installBtn.onclick = async () => {
      if (!deferredPrompt) return;

      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      console.log(`User ${outcome} the install prompt`);

      if (outcome === "accepted") {
        installBtn.style.display = "none";
      }

      deferredPrompt = null;
    };

    document.body.appendChild(installBtn);

    setTimeout(() => {
      if (installBtn.parentNode) {
        installBtn.style.opacity = "0.7";
      }
    }, 10000);
  });

  window.addEventListener("appinstalled", () => {
    console.log("✅ PWA installed successfully");
    const installBtn = document.getElementById("pwa-install-btn");
    if (installBtn) installBtn.style.display = "none";
  });
}

async function checkPWASatus() {
  const status = {
    serviceWorker: "not supported",
    installable: false,
    standalone: false,
    notifications: "denied",
    storage: "unknown",
  };

  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.getRegistration();
    status.serviceWorker = registration ? "registered" : "not registered";
  }

  let deferredPrompt = window.deferredPrompt;
  status.installable = !!deferredPrompt;

  status.standalone = window.matchMedia("(display-mode: standalone)").matches;

  status.notifications = Notification.permission;

  if ("indexedDB" in window) {
    status.storage = "supported";
  }

  return status;
}

window.checkPWASatus = checkPWASatus;
window.syncManager = syncManager;

window.testOffline = async () => {
  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      console.log("Service Worker scope:", registration.scope);
      console.log("Service Worker state:", registration.active?.state);

      const cacheNames = await caches.keys();
      console.log("Available caches:", cacheNames);

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        console.log(`Cache "${cacheName}" has ${keys.length} items`);
      }
    }
  }
};
