import {
  generateStoryItemTemplate,
  generateStoryListEmptyTemplate,
  generateStoryListErrorTemplate,
  generateLoaderAbsoluteTemplate,
  generateBookmarkControlsTemplate,
} from "../../templates";
import Database from "../../data/database";
import BookmarkPresenter from "./bookmark-presenter";
import Swal from "sweetalert2";

export default class BookmarkPage {
  #presenter = null;
  #isAdvancedView = false;

  async render() {
    return `
      <section class="container">
        <div class="bookmark-header">
          <h1 class="section-title">
            <i class="fas fa-bookmark"></i> Story Tersimpan
            <span id="bookmark-count" class="badge"></span>
          </h1>
          <p class="text-muted">Semua story yang Anda simpan untuk dibaca nanti</p>
        </div>
      </section>

      <section class="container">
        <div class="story-list__container">
          <div class="advanced-controls-toggle mb-3">
            <button id="toggle-advanced" class="btn btn-sm btn-outline">
              <i class="fas fa-sliders-h"></i> Tampilkan Kontrol Lanjutan
            </button>
          </div>

          <div id="basic-controls" class="mb-4">
            ${generateBookmarkControlsTemplate()}
            
            <div class="search-bar mt-3">
              <div class="form-control-group">
                <label for="search-input" class="form-label visually-hidden">Cari story</label>
                <div class="input-group">
                  <input type="text" id="search-input" class="form-control" 
                    placeholder="Cari story berdasarkan nama atau deskripsi...">
                  <button id="search-button" class="btn btn-primary" aria-label="Klik untuk mencari">
                    <i class="fas fa-search"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div id="advanced-controls" class="advanced-controls mb-4" style="display: none;">
            <div class="card">
              <div class="card-header">
                <h5 class="mb-0"><i class="fas fa-filter"></i> Filter Lanjutan</h5>
              </div>
              <div class="card-body">
                <div class="row mb-3">
                  <div class="col-md-6">
                    <label for="start-date" class="form-label">Dari Tanggal</label>
                    <input type="date" id="start-date" class="form-control">
                  </div>
                  <div class="col-md-6">
                    <label for="end-date" class="form-label">Sampai Tanggal</label>
                    <input type="date" id="end-date" class="form-control">
                  </div>
                </div>
                
                <div class="d-flex gap-2">
                  <button id="apply-filter" class="btn btn-primary">
                    <i class="fas fa-check"></i> Terapkan Filter
                  </button>
                  <button id="clear-filter" class="btn btn-outline-secondary">
                    <i class="fas fa-times"></i> Hapus Filter
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div id="story-list" class="mt-4"></div>
          <div id="story-list-loading-container"></div>
          <div id="bookmark-stats" class="mt-4 text-muted small"></div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new BookmarkPresenter({
      view: this,
      model: Database,
    });

    this.#setupEventListeners();
    await this.#presenter.initialGallery();
  }

  #setupEventListeners() {
    document.getElementById("toggle-advanced").addEventListener("click", () => {
      this.#toggleAdvancedView();
    });

    const sortSelect = document.getElementById("sort-select");
    if (sortSelect) {
      sortSelect.addEventListener("change", async (event) => {
        const [sortBy, order] = event.target.value.split("_");
        await this.#presenter.applySort(sortBy, order);
      });
    }

    const searchInput = document.getElementById("search-input");
    const searchButton = document.getElementById("search-button");
    
    let searchTimeout;
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        this.#presenter.searchStories(searchInput.value);
      }, 500);
    });
    
    searchButton.addEventListener("click", () => {
      this.#presenter.searchStories(searchInput.value);
    });

    document.getElementById("apply-filter").addEventListener("click", () => {
      const startDate = document.getElementById("start-date").value;
      const endDate = document.getElementById("end-date").value;
      this.#presenter.filterByDateRange(startDate, endDate);
    });

    document.getElementById("clear-filter").addEventListener("click", async () => {
      document.getElementById("start-date").value = "";
      document.getElementById("end-date").value = "";
      document.getElementById("search-input").value = "";
      await this.#presenter.clearFilter();
    });

  }

  #toggleAdvancedView() {
    this.#isAdvancedView = !this.#isAdvancedView;
    const advancedControls = document.getElementById("advanced-controls");
    const toggleButton = document.getElementById("toggle-advanced");
    
    if (this.#isAdvancedView) {
      advancedControls.style.display = "block";
      toggleButton.innerHTML = '<i class="fas fa-times"></i> Sembunyikan Kontrol Lanjutan';
      toggleButton.classList.remove("btn-outline");
      toggleButton.classList.add("btn-primary");
    } else {
      advancedControls.style.display = "none";
      toggleButton.innerHTML = '<i class="fas fa-sliders-h"></i> Tampilkan Kontrol Lanjutan';
      toggleButton.classList.remove("btn-primary");
      toggleButton.classList.add("btn-outline");
    }
  }

  populateStoryList(stories) {
    const storyListElement = document.getElementById("story-list");
    
    if (stories.length === 0) {
      storyListElement.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-inbox fa-3x text-muted mb-3"></i>
          <h3>Tidak ada story tersimpan</h3>
          <p class="text-muted">Simpan story favorit Anda untuk dibaca nanti</p>
          <a href="#/" class="btn btn-primary">
            <i class="fas fa-eye"></i> Jelajahi Story
          </a>
        </div>
      `;
      return;
    }

    const html = stories.reduce((accumulator, story) => {
      return accumulator + generateStoryItemTemplate({ ...story });
    }, "");

    storyListElement.innerHTML = `
      <div class="story-list">
        ${html}
      </div>
    `;
  }

  showEmptyState() {
    document.getElementById("story-list").innerHTML = generateStoryListEmptyTemplate();
  }

  showError(message) {
    Swal.fire({
      icon: "warning",
      title: "Gagal Memuat",
      text: message,
      confirmButtonColor: "#ffc107",
    }).then(() => {
      document.getElementById("story-list").innerHTML = generateStoryListErrorTemplate(message);
    });
  }

  updateStats(count) {
    const countElement = document.getElementById("bookmark-count");
    const statsElement = document.getElementById("bookmark-stats");
    
    if (countElement) {
      countElement.textContent = count;
      countElement.className = `badge ${count > 0 ? 'bg-primary' : 'bg-secondary'}`;
    }
    
    if (statsElement) {
      statsElement.innerHTML = `
        <i class="fas fa-info-circle"></i> Menampilkan ${count} story tersimpan
        ${this.#isAdvancedView ? ' (dengan filter aktif)' : ''}
      `;
    }
  }

  showLoading() {
    document.getElementById("story-list-loading-container").innerHTML = 
      generateLoaderAbsoluteTemplate();
  }

  hideLoading() {
    document.getElementById("story-list-loading-container").innerHTML = "";
  }
}
