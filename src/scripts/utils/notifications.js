import { convertBase64ToUint8Array } from "./index";
import CONFIG from "../config";
import {
  subscribePushNotification,
  unsubscribePushNotification,
} from "../data/api";
import Swal from "sweetalert2";

export function isNotificationAvailable() {
  return "Notification" in window;
}

export function isNotificationGranted() {
  return Notification.permission === "granted";
}

export async function requestNotificationPermission() {
  if (!isNotificationAvailable()) {
    console.error("Notification API unsupported.");
    return false;
  }

  if (isNotificationGranted()) {
    return true;
  }

  const status = await Notification.requestPermission();

  if (status === "denied") {
    Swal.fire(
      "Gagal!",
      "Izin notifikasi ditolak. Tidak dapat menerima pembaruan.",
      "error"
    );
    return false;
  }

  if (status === "default") {
    return false;
  }

  return true;
}

export async function getPushSubscription() {
  if (!('serviceWorker' in navigator)) {
    console.warn("Service Worker tidak tersedia");
    return null;
  }
  
  try {
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  } catch (error) {
    console.error('Error getting push subscription:', error);
    return null;
  }
}

export async function isCurrentPushSubscriptionAvailable() {
  const subscription = await getPushSubscription();
  return !!subscription;
}

export function generateSubscribeOptions() {
  return {
    userVisibleOnly: true,
    applicationServerKey: convertBase64ToUint8Array(CONFIG.VAPID_PUBLIC_KEY),
  };
}

export async function subscribe() {
  console.log('Subscribe function called');
  
  if (!('serviceWorker' in navigator)) {
    Swal.fire("Error", "Browser tidak mendukung Service Worker", "error");
    return;
  }

  if (!(await requestNotificationPermission())) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    
    const existingSubscription = await registration.pushManager.getSubscription();
    if (existingSubscription) {
      Swal.fire("Info", "Anda sudah berlangganan notifikasi.", "info");
      return;
    }

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertBase64ToUint8Array(CONFIG.VAPID_PUBLIC_KEY)
    });

    console.log('Push Subscription created:', subscription.toJSON());

    const { endpoint, keys } = subscription.toJSON();
    const response = await subscribePushNotification({ endpoint, keys });

    if (!response.ok) {
      throw new Error('Failed to save subscription to server');
    }

    Swal.fire({
      icon: "success",
      title: "Berhasil!",
      text: "Notifikasi telah diaktifkan.",
      timer: 2000,
      showConfirmButton: false
    });
    
    return subscription;
  } catch (error) {
    console.error('Subscribe error:', error);
    
    let errorMessage = "Langganan notifikasi gagal diaktifkan.";
    if (error.message.includes('vapid')) {
      errorMessage = "VAPID key tidak valid. Periksa konfigurasi server.";
    } else if (error.message.includes('permission')) {
      errorMessage = "Izin notifikasi ditolak.";
    }
    
    Swal.fire("Gagal!", errorMessage, "error");
    throw error;
  }
}

export async function unsubscribe() {
  console.log('Unsubscribe function called');
  
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      Swal.fire("Info", "Anda belum berlangganan notifikasi.", "info");
      return;
    }

    const { endpoint } = subscription.toJSON();
    await unsubscribePushNotification({ endpoint });

    const success = await subscription.unsubscribe();
    
    if (success) {
      Swal.fire({
        icon: "success",
        title: "Berhasil!",
        text: "Notifikasi dinonaktifkan.",
        timer: 2000,
        showConfirmButton: false
      });
    } else {
      throw new Error('Failed to unsubscribe');
    }
  } catch (error) {
    console.error('Unsubscribe error:', error);
    Swal.fire("Gagal!", "Langganan notifikasi gagal dinonaktifkan.", "error");
    throw error;
  }
}

export async function showFormattedNotification(title, body, data = {}) {
  if (!('serviceWorker' in navigator)) {
    console.error('Service Worker not available for notifications');
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    
    await registration.showNotification(title, {
      body: body,
      icon: '/favicon.png',
      badge: '/favicon.png',
      vibrate: [200, 100, 200],
      data: {
        ...data,
        url: window.location.origin,
        timestamp: Date.now()
      },
      actions: [
        {
          action: 'view-story',
          title: 'Lihat'
        },
        {
          action: 'dismiss',
          title: 'Tutup'
        }
      ],
      requireInteraction: true,
      tag: 'formatted-notification'
    });
    
    console.log('Formatted notification shown:', title);
  } catch (error) {
    console.error('Error showing formatted notification:', error);
  }
}
