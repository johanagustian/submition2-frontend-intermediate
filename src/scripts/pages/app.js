import { getActiveRoute } from "../routes/url-parser";
import {
  generateAuthenticatedNavigationListTemplate,
  generateMainNavigationListTemplate,
  generateSubscribeButtonTemplate,
  generateUnauthenticatedNavigationListTemplate,
  generateUnsubscribeButtonTemplate,
} from "../templates";
import {
  isServiceWorkerAvailable,
  setupSkipToContent,
  transitionHelper,
} from "../utils";
import { getAccessToken, getLogout } from "../utils/auth";
import { routes } from "../routes/routes";
import {
  isCurrentPushSubscriptionAvailable,
  subscribe,
  unsubscribe,
} from "../utils/notifications";

export default class App {
  #content;
  #drawerButton;
  #drawerNavigation;
  #skipLinkButton;

  constructor({ content, drawerNavigation, drawerButton, skipLinkButton }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#drawerNavigation = drawerNavigation;
    this.#skipLinkButton = skipLinkButton;

    this.#init();
  }

  #init() {
    setupSkipToContent(this.#skipLinkButton, this.#content);

    if (this.#drawerButton && this.#drawerNavigation) {
      // PERBAIKAN: Menambahkan label aksesibilitas untuk tombol hamburger
      this.#drawerButton.setAttribute('aria-label', 'Buka menu navigasi');
      this.#setupDrawer();
    } else {
      console.error(
        "Drawer elements not found. Hamburger menu disabled. (Periksa ID di index.html)"
      );
    }
  }

  #setupDrawer() {
    this.#drawerButton.addEventListener("click", (event) => {
      event.stopPropagation();
      this.#drawerNavigation.classList.toggle("open");
      
      // Update aria-label berdasarkan status drawer
      const isOpen = this.#drawerNavigation.classList.contains("open");
      this.#drawerButton.setAttribute('aria-label', isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    });

    document.body.addEventListener("click", (event) => {
      const isTargetInsideDrawer = this.#drawerNavigation.contains(
        event.target
      );
      const isTargetInsideButton = this.#drawerButton.contains(event.target);

      const isDrawerOpen = this.#drawerNavigation.classList.contains("open");

      if (isDrawerOpen) {
        if (!(isTargetInsideDrawer || isTargetInsideButton)) {
          this.#drawerNavigation.classList.remove("open");
          this.#drawerButton.setAttribute('aria-label', 'Buka menu navigasi');
          return;
        }

        if (event.target.tagName === "A" || event.target.tagName === "BUTTON") {
          setTimeout(() => {
            this.#drawerNavigation.classList.remove("open");
            this.#drawerButton.setAttribute('aria-label', 'Buka menu navigasi');
          }, 50);
        }
      }
    });
  }

  #setupNavigationList() {
    const isLogin = !!getAccessToken();

    const navListMain = document.getElementById("navlist-main");
    const navList = document.getElementById("navlist");

    if (!navListMain || !navList) {
      console.error(
        "Navigation list elements (navlist-main or navlist) not found."
      );
      return;
    }

    if (!isLogin) {
      navListMain.innerHTML = "";
      navList.innerHTML = generateUnauthenticatedNavigationListTemplate();
      return;
    }

    navListMain.innerHTML = generateMainNavigationListTemplate();
    navList.innerHTML = generateAuthenticatedNavigationListTemplate();

    const logoutButton = document.getElementById("logout-button");
    if (logoutButton) {
      logoutButton.addEventListener("click", (event) => {
        event.preventDefault();

        if (confirm("Apakah Anda yakin ingin keluar?")) {
          getLogout();
          location.hash = "/login";
        }
      });
    }
  }

  async #setupPushNotification() {
    const pushNotificationTools = document.getElementById(
      "push-notification-tools"
    );

    if (!pushNotificationTools || !getAccessToken()) {
      return;
    }

    // PERBAIKAN: Menambahkan role="status" agar screen reader tahu konten sedang berubah
    pushNotificationTools.innerHTML = `
      <div class="notification-status" role="status" style="display: inline-flex; align-items: center; gap: 8px;">
        <span class="notification-loading" style="color: #666; font-size: 12px;">
          <i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Memuat status notifikasi...
        </span>
      </div>
    `;

    if (!("PushManager" in window) || !("Notification" in window)) {
      pushNotificationTools.innerHTML = `
        <div class="notification-unsupported" style="color: #999; font-size: 12px;">
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Browser tidak mendukung notifikasi
        </div>
      `;
      return;
    }

    if (!("serviceWorker" in navigator)) {
      pushNotificationTools.innerHTML = `
        <div class="notification-unsupported" style="color: #999; font-size: 12px;">
          <i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Service Worker tidak tersedia
        </div>
      `;
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const permission = Notification.permission;
      
      switch (permission) {
        case "denied":
          pushNotificationTools.innerHTML = `
            <button class="btn btn-sm" aria-label="Izin notifikasi ditolak" style="background: #6c757d; color: white; padding: 6px 12px; border-radius: 4px; font-size: 12px; cursor: not-allowed;" disabled>
              <i class="fas fa-bell-slash" aria-hidden="true"></i> Izin Ditolak
            </button>
            <div class="permission-hint" style="font-size: 10px; color: #999; margin-top: 4px;">
              Ubah di pengaturan browser
            </div>
          `;
          return;
          
        case "default":
          pushNotificationTools.innerHTML = `
            <button id="request-permission" class="btn btn-sm" aria-label="Izinkan menerima notifikasi" style="background: #ffc107; color: #000; padding: 6px 12px; border-radius: 4px; font-size: 12px;">
              <i class="fas fa-bell" aria-hidden="true"></i> Izinkan Notifikasi
            </button>
          `;
          
          document.getElementById("request-permission").addEventListener("click", async () => {
            const newPermission = await Notification.requestPermission();
            if (newPermission === "granted") {
              setTimeout(() => this.#setupPushNotification(), 1000);
            } else {
              this.#setupPushNotification();
            }
          });
          return;
          
        case "granted":
          let subscription;
          try {
            subscription = await registration.pushManager.getSubscription();
          } catch (error) {
            console.error("Error checking subscription:", error);
          }
          
          if (subscription) {
            pushNotificationTools.innerHTML = `
              <div class="notification-subscribed" style="display: inline-flex; align-items: center; gap: 8px;">
                <button id="unsubscribe-button" class="btn btn-sm" aria-label="Matikan notifikasi" style="background: #28a745; color: white; padding: 6px 12px; border-radius: 4px; font-size: 12px; display: flex; align-items: center; gap: 6px;">
                  <i class="fas fa-bell active" aria-hidden="true"></i>
                  <span>Notifikasi Aktif</span>
                </button>
              </div>
            `;
            
            document.getElementById("unsubscribe-button").addEventListener("click", async (e) => {
              const btn = e.currentTarget;
              btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Memproses...';
              btn.disabled = true;
              
              try {
                await unsubscribe();
                setTimeout(() => this.#setupPushNotification(), 1000);
              } catch (error) {
                console.error("Unsubscribe error:", error);
                btn.innerHTML = '<i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Gagal';
                setTimeout(() => this.#setupPushNotification(), 2000);
              }
            });
            
          } else {
            pushNotificationTools.innerHTML = `
              <div class="notification-unsubscribed" style="display: inline-flex; align-items: center; gap: 8px;">
                <button id="subscribe-button" class="btn btn-sm" aria-label="Aktifkan notifikasi story baru" style="background: #dc3545; color: white; padding: 6px 12px; border-radius: 4px; font-size: 12px; display: flex; align-items: center; gap: 6px;">
                  <i class="fas fa-bell-slash" aria-hidden="true"></i>
                  <span>Aktifkan Notifikasi</span>
                </button>
              </div>
            `;
            
            document.getElementById("subscribe-button").addEventListener("click", async (e) => {
              const btn = e.currentTarget;
              btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Memproses...';
              btn.disabled = true;
              
              try {
                await subscribe();
                setTimeout(() => this.#setupPushNotification(), 1000);
              } catch (error) {
                console.error("Subscribe error:", error);
                btn.innerHTML = '<i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Gagal';
                setTimeout(() => this.#setupPushNotification(), 2000);
              }
            });
          }
          break;
      }
      
    } catch (error) {
      console.error("Setup push notification error:", error);
      pushNotificationTools.innerHTML = `
        <div class="notification-error" style="color: #999; font-size: 12px;">
          <i class="fas fa-exclamation-circle" aria-hidden="true"></i> Notifikasi tidak tersedia
        </div>
      `;
    }
  }

  async renderPage() {
    const url = getActiveRoute();
    const route = routes[url];

    const page = route();

    if (!page) {
      return;
    }

    const transition = transitionHelper({
      updateDOM: async () => {
        this.#content.innerHTML = await page.render();
        page.afterRender();
      },
    });

    transition.ready.catch(console.error);
    transition.updateCallbackDone.then(() => {
      scrollTo({ top: 0, behavior: "instant" });
      this.#setupNavigationList();

      if (isServiceWorkerAvailable()) {
        this.#setupPushNotification();
      }
    });
  }
}
