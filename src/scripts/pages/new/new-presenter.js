import { syncReport } from "../../utils/sync-manager"; 
import { getAccessToken } from "../../utils/auth";
import { sendStoryToAllUserViaNotification } from "../../data/api";
import Database from "../../data/database";

export default class NewPresenter {
  #view;
  #model;

  constructor({ view, model }) {
    this.#view = view;
    this.#model = model;
  }

  async showNewFormMap() {
    this.#view.showMapLoading();
    try {
      await this.#view.initialMap();
    } catch (error) {
      console.error("showNewFormMap: error:", error);
    } finally {
      this.#view.hideMapLoading();
    }
  }

  async postNewStory({ description, photo, lat, lon }) {
    this.#view.showSubmitLoadingButton();

    const formData = new FormData();
    formData.append("description", description);
    formData.append("photo", photo);
    if (lat) formData.append("lat", lat);
    if (lon) formData.append("lon", lon);

    const request = this.#createStoryRequest(formData);

    try {
      await syncReport(request, async (result) => {
        if (result && result.message) {
          if (result.message === "OFFLINE_QUEUED") {
            this.#view.storeSuccessfully(
              "Anda sedang offline. Story berhasil diantrekan dan akan dikirim ketika koneksi internet tersedia."
            );
          } else if (result.message === "QUEUED_DUE_TO_SERVER_ERROR") {
            this.#view.storeSuccessfully(
              "Terjadi kesalahan server. Story diantrekan untuk dikirim ulang."
            );
          } else if (result.message === "INITIALIZATION_FAILED") {
            await this.#saveToIndexedDB(description, photo, lat, lon);
            this.#view.storeSuccessfully(
              "Sistem sync tidak tersedia. Story disimpan secara lokal."
            );
          }
        } else if (result && result.ok) {
          try {
            const responseJson = await result.json();
            if (responseJson.storyId) {
              await this.#notifyToAllUser(responseJson.storyId);
            }
            this.#view.storeSuccessfully(
              responseJson.message || "Story berhasil dibuat."
            );
          } catch (jsonError) {
            console.error("Error parsing JSON:", jsonError);
            this.#view.storeSuccessfully("Story berhasil dibuat.");
          }
        } else if (result && result.status) {
          try {
            const errorJson = await result.json();
            throw new Error(errorJson.message || "Gagal membuat story.");
          } catch (jsonError) {
            throw new Error("Gagal membuat story. Status: " + result.status);
          }
        } else {
          throw new Error("Terjadi kesalahan yang tidak diketahui.");
        }
      });
    } catch (error) {
      console.error("postNewStory: error:", error);
      
      try {
        await this.#saveToIndexedDB(description, photo, lat, lon);
        this.#view.storeSuccessfully(
          "Gagal mengirim ke server. Story disimpan secara lokal."
        );
      } catch (dbError) {
        this.#view.storeFailed(error.message || "Terjadi kesalahan jaringan.");
      }
    } finally {
      this.#view.hideSubmitLoadingButton();
    }
  }
  #createStoryRequest(formData) {
    const accessToken = getAccessToken();

    if (!accessToken) {
      throw new Error("Anda harus login untuk membuat story.");
    }

    const url = "https://story-api.dicoding.dev/v1/stories";

    return new Request(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });
  }

  async #saveToIndexedDB(description, photo, lat, lon) {
    try {
      await Database.savePendingStory({
        description,
        photo,
        lat: lat || null,
        lon: lon || null,
        createdAt: new Date().toISOString()
      });
      console.log("Story saved to IndexedDB for offline sync");
    } catch (error) {
      console.error("Failed to save to IndexedDB:", error);
      throw error;
    }
  }

  async #notifyToAllUser(storyId) {
    try {
      const result = await sendStoryToAllUserViaNotification(storyId);
      
      if (result.ok) {
        console.log("✅ Formatted notification sent for story:", storyId);
        
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'LOCAL_NOTIFICATION',
            title: 'Story Anda Telah Dibagikan! 🎉',
            body: 'Story Anda berhasil dibuat dan notifikasi telah dikirim ke semua pengguna.',
            data: { storyId, timestamp: new Date().toISOString() }
          });
        }
        
        return true;
      } else {
        console.warn("⚠️ Server notification failed, sending local fallback");
        
        return true;
      }
    } catch (error) {
      console.error("#notifyToAllUser: error:", error);
      
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Story Berhasil', {
          body: 'Story Anda berhasil dibuat!',
          icon: '/favicon.png'
        });
      }
      
      return false; 
    }
  }
}