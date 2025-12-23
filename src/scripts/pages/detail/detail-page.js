import {
  generateLoaderTemplate,
  generateSaveStoryButtonTemplate,
  generateRemoveStoryButtonTemplate,
  generateStoryDetailTemplate,
} from "../../templates";
import StoryDetailPresenter from "./detail-presenter";
import Map from "../../utils/map";
import * as CityCareAPI from "../../data/api";
import { parseActivePathname } from "../../routes/url-parser";

export default class StoryDetailPage { 
  #presenter = null;
  #map = null;
  #storyData = null; 

  constructor() {}

  async render() {
    return `
      <section class="container">
        <div id="story-detail">
          <div class="story-detail__loading" style="text-align: center; padding: 50px;" role="status">
            ${generateLoaderTemplate()}
            <p style="margin-top: 20px;">Memuat detail story...</p>
          </div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    const { id: storyId } = parseActivePathname(); 
    
    if (!storyId) {
        this.populateStoryDetailError("ID Story tidak ditemukan di URL. Silakan kembali.");
        return; 
    }

    this.#presenter = new StoryDetailPresenter(storyId, {
      view: this,
      apiModel: CityCareAPI,
    });

    await this.#presenter.showStoryDetail();
  }

  populateStoryDetail(message, story) {
    this.#storyData = story; 
    const storyDetailElement = document.getElementById("story-detail");
    
    storyDetailElement.innerHTML = generateStoryDetailTemplate({ 
        title: story.description.substring(0, 30),
        description: story.description,
        photoUrl: story.photoUrl,
        location: {
            latitude: story.lat,
            longitude: story.lon,
            placeName: story.name || 'Lokasi Story'
        },
        reporterName: story.name || 'Unknown', 
        createdAt: story.createdAt || new Date().toISOString(),
    });
    
    this.#presenter.initSaveStoryAction(); 
  }

  populateStoryDetailError(message) {
    const storyDetailElement = document.getElementById("story-detail");
    storyDetailElement.innerHTML = `
      <div class="story-detail__error" style="text-align: center; padding: 50px;" role="alert">
        <h2>Terjadi Kesalahan</h2>
        <p>${message || "Gagal memuat detail story"}</p>
        <a href="#/" class="btn" style="margin-top: 20px;">Kembali ke Beranda</a>
      </div>
    `;
  }

  displayRemoveButton(handler) {
    const actionContainer = document.getElementById('save-actions-container');
    if (!actionContainer) return;
    actionContainer.innerHTML = generateRemoveStoryButtonTemplate();
    document.getElementById('detail-remove').addEventListener('click', handler);
  }

  displaySaveButton(handler) {
    const actionContainer = document.getElementById('save-actions-container');
    if (!actionContainer) return;
    actionContainer.innerHTML = generateSaveStoryButtonTemplate();
    document.getElementById('detail-save').addEventListener('click', handler);
  }

  async initialMap(lat, lon, storyData) {
    try {
      if (!document.getElementById("map")) return; 
      
      const mapElement = document.getElementById("map");
      mapElement.style.height = "400px";
      mapElement.style.width = "100%";
      mapElement.style.minHeight = "400px";

      this.#map = await Map.build("#map", {
        center: [lat, lon],
        zoom: 15,
      });

      const popupContent = `
        <div class="map-popup-simple">
          <strong>Lokasi Story</strong>
        </div>
      `;

      const marker = this.#map.addMarker(
        [lat, lon],
        {
          // PERBAIKAN: Alt teks deskriptif untuk aksesibilitas marker
          alt: `Lokasi story milik ${storyData.name || 'pengguna'}`,
          title: storyData.description,
        },
        {
          content: popupContent,
          className: "simple-popup",
        }
      );

      marker.addEventListener("mouseover", function () {
        this.openPopup();
      });

      marker.addEventListener("mouseout", function () {
        this.closePopup();
      });

      setTimeout(() => {
        if (this.#map && this.#map.invalidateSize) {
          this.#map.invalidateSize();
        }
      }, 500);
    } catch (error) {
      console.error("Error initializing map:", error);
    }
  }
}