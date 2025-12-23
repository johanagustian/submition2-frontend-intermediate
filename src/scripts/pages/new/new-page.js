import NewPresenter from "./new-presenter";
import { convertBase64ToBlob } from "../../utils";
import * as CityCareAPI from "../../data/api";
import { generateLoaderAbsoluteTemplate } from "../../templates";
import Camera from "../../utils/camera";
import Map from "../../utils/map";
import Swal from "sweetalert2";

export default class NewPage {
  #presenter = null;
  #form = null;
  #camera = null;
  #isCameraOpen = false;
  #takenPhoto = null;
  #map = null;
  #draggableMarker = null;

  async render() {
    return `
      <section>
        <div class="new-report__header">
          <div class="container">
            <h1 class="new-report__header__title">Buat Story Baru</h1>
          </div>
        </div>
      </section>
  
      <section class="container">
        <div class="form-container">
          <form id="new-form" class="form-content">
            <div class="form-control">
              <label for="description-input" class="form-label">Deskripsi Story</label>
              <textarea
                id="description-input"
                name="description"
                placeholder="Tuliskan deskripsi story Anda"
                required
              ></textarea>
            </div>

            <div class="form-control">
              <label for="documentations-input" class="form-label">Foto Dokumentasi</label>
              
              <div class="new-form__documentations__buttons mt-2">
                <button id="open-file-input-button" class="btn btn-outline" type="button">Pilih File</button>
                <input
                  id="documentations-input"
                  class="new-form__documentations__input"
                  name="photo"
                  type="file"
                  accept="image/*"
                  required
                >
                <button id="open-documentations-camera-button" class="btn btn-outline" type="button">
                  Buka Kamera
                </button>
              </div>

              <div id="camera-container" class="new-form__camera__container mt-2">
                <video id="camera-video" class="new-form__camera__video" autoplay muted playsinline>
                  Video stream not available.
                </video>
                <canvas id="camera-canvas" class="new-form__camera__canvas"></canvas>

                <div class="new-form__camera__tools">
                  <select id="camera-select" aria-label="Pilih kamera"></select>
                  <div class="new-form__camera__tools_buttons">
                    <button id="camera-take-button" class="btn" type="button">
                      Ambil Gambar
                    </button>
                  </div>
                </div>
              </div>
              
              <div id="documentation-output-container" class="mt-2">
                </div>
            </div>
            
            <div class="form-control">
              <label class="form-label" id="location-label">Lokasi (Opsional)</label>
              
              <div class="new-form__location__container mt-2" aria-labelledby="location-label">
                <div class="new-form__location__map__container">
                  <div id="map" class="new-form__location__map" aria-label="Peta interaktif untuk memilih lokasi Story"></div>
                  <div id="map-loading-container"></div>
                </div>
                <div class="new-form__location__lat-lng">
                  <label for="latitude-input">Latitude:</label>
                  <input id="latitude-input" type="number" name="lat" value="" disabled readonly>
                  <label for="longitude-input">Longitude:</label>
                  <input id="longitude-input" type="number" name="lon" value="" disabled readonly>
                </div>
                <button id="remove-location-button" class="btn btn-transparent" type="button" style="display:none;">
                    Hapus Lokasi
                </button>
              </div>
            </div>
            
            <div class="form-buttons">
              <span id="submit-button-container">
                <button class="btn" type="submit">Buat Story</button>
              </span>
              <a class="btn btn-outline" href="#/">Batal</a>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new NewPresenter({
      view: this,
      model: CityCareAPI,
    });
    this.#takenPhoto = null;

    this.#setupForm();

    await this.#presenter.showNewFormMap();
  }

  #setupForm() {
    this.#form = document.getElementById("new-form");
    this.#form.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!this.#takenPhoto) {
        this.storeFailed("Mohon masukkan foto untuk Story Anda.");
        return;
      }

      const lat = this.#form.elements.namedItem("lat").value;
      const lon = this.#form.elements.namedItem("lon").value;

      const data = {
        description: this.#form.elements.namedItem("description").value,
        photo: this.#takenPhoto,
        lat: lat && lon ? lat : null,
        lon: lon && lat ? lon : null,
      };
      await this.#presenter.postNewStory(data);
    });

    document
      .getElementById("open-file-input-button")
      .addEventListener("click", () => {
        document.getElementById("documentations-input").click();
      });

    document
      .getElementById("documentations-input")
      .addEventListener("change", (event) => {
        if (event.target.files.length > 0) {
          this.#addTakenPicture(event.target.files[0]);
          this.#populateTakenPicture();
          this.closeCamera();
        }
      });

    const cameraContainer = document.getElementById("camera-container");
    const openCameraButton = document.getElementById(
      "open-documentations-camera-button"
    );

    openCameraButton.addEventListener("click", async (event) => {
      if (this.#isCameraOpen) {
        this.closeCamera();
        event.currentTarget.textContent = "Buka Kamera";
      } else {
        cameraContainer.classList.add("open");
        event.currentTarget.textContent = "Tutup Kamera";
        this.#isCameraOpen = true;
        this.#setupCamera();
        this.#camera.launch();
      }
    });

    document
      .getElementById("remove-location-button")
      .addEventListener("click", () => {
        this.#updateLatLngInput(null, null);
        document.getElementById("remove-location-button").style.display =
          "none";

        if (this.#draggableMarker) {
          this.#draggableMarker.remove();
          this.#draggableMarker = null;
        }
      });

    this.#form.elements
      .namedItem("description")
      .addEventListener("invalid", () => {
        this.storeFailed("Deskripsi Story harus diisi.");
      });
  }

  closeCamera() {
    const cameraContainer = document.getElementById("camera-container");
    const openCameraButton = document.getElementById(
      "open-documentations-camera-button"
    );

    cameraContainer.classList.remove("open");
    this.#isCameraOpen = false;
    openCameraButton.textContent = "Buka Kamera";

    if (this.#camera) {
      this.#camera.stop();
    }
  }

  async initialMap() {
    this.#map = await Map.build("#map", {
      zoom: 15,
      locate: true,
    });

    const removeLocationButton = document.getElementById(
      "remove-location-button"
    );

    const centerCoordinate = this.#map.getCenter();
    const [defaultLat, defaultLon] = [
      centerCoordinate.latitude,
      centerCoordinate.longitude,
    ];

    this.#draggableMarker = this.#map.addMarker([defaultLat, defaultLon], {
      draggable: "true",
    });

    this.#updateLatLngInput(defaultLat, defaultLon);
    removeLocationButton.style.display = "inline-block";

    this.#draggableMarker.addEventListener("move", (moveEvent) => {
      const movedCoordinate = moveEvent.target.getLatLng();
      this.#updateLatLngInput(movedCoordinate.lat, movedCoordinate.lng);
    });

    this.#map.addMapEventListener("click", (event) => {
      const coordinate = event.latlng;

      if (!this.#draggableMarker) {
        this.#draggableMarker = this.#map.addMarker(
          [coordinate.lat, coordinate.lng],
          { draggable: "true" }
        );
        this.#draggableMarker.addEventListener("move", (moveEvent) => {
          const movedCoordinate = moveEvent.target.getLatLng();
          this.#updateLatLngInput(movedCoordinate.lat, movedCoordinate.lng);
        });
      } else {
        this.#draggableMarker.setLatLng(coordinate);
      }

      this.#updateLatLngInput(coordinate.lat, coordinate.lng);
      event.sourceTarget.setView(coordinate);
      removeLocationButton.style.display = "inline-block";
    });
  }

  #updateLatLngInput(latitude, longitude) {
    this.#form.elements.namedItem("lat").value = latitude ?? "";
    this.#form.elements.namedItem("lon").value = longitude ?? "";
  }

  #setupCamera() {
    if (!this.#camera) {
      this.#camera = new Camera({
        video: document.getElementById("camera-video"),
        cameraSelect: document.getElementById("camera-select"),
        canvas: document.getElementById("camera-canvas"),
      });
    }

    this.#camera.addCheeseButtonListener("#camera-take-button", async () => {
      const image = await this.#camera.takePicture();
      if (image) {
        await this.#addTakenPicture(image);
        this.#populateTakenPicture();
        this.closeCamera();
      }
    });
  }

  async #addTakenPicture(image) {
    this.#takenPhoto = image;
  }

  #populateTakenPicture() {
    const container = document.getElementById("documentation-output-container");

    if (!this.#takenPhoto) {
      container.innerHTML = "<p>Belum ada foto yang dipilih.</p>";
      return;
    }

    const imageUrl = URL.createObjectURL(this.#takenPhoto);
    container.innerHTML = `
        <div style="position: relative; width: 100%; max-width: 300px; margin: auto;">
            <img src="${imageUrl}" alt="Foto Story" style="width: 100%; height: auto; border-radius: 8px;">
        </div>
    `;
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File([], "placeholder.jpg", { type: "image/jpeg" })
    );
    document.getElementById("documentations-input").files = dataTransfer.files;
  }

  clearForm() {
    this.#form.reset();
    this.#populateTakenPicture();
  }

  showMapLoading() {
    document.getElementById("map-loading-container").innerHTML =
      generateLoaderAbsoluteTemplate();
  }

  hideMapLoading() {
    document.getElementById("map-loading-container").innerHTML = "";
  }

  showSubmitLoadingButton() {
    document.getElementById("submit-button-container").innerHTML = `
      <button class="btn" type="submit" disabled>
        <i class="fas fa-spinner loader-button"></i> Mengirim...
      </button>
    `;
  }

  hideSubmitLoadingButton() {
    document.getElementById("submit-button-container").innerHTML = `
      <button class="btn" type="submit">Buat Story</button>
    `;
  }

  storeSuccessfully(message) {
  console.log("Story created successfully:", message);
  Swal.fire({
    icon: "success",
    title: "Berhasil!",
    text: message,
    confirmButtonColor: "#0d6efd",
    timer: 3000,
  }).then(() => {
    this.clearForm();
    this.#takenPhoto = null;
    location.hash = "/";
  });
}

  storeFailed(message) {
  console.error("Story creation failed:", message);
  Swal.fire({
    icon: "error",
    title: "Gagal!",
    text: message || "Terjadi kesalahan yang tidak diketahui",
    confirmButtonColor: "#dc3545",
  });
}
}
