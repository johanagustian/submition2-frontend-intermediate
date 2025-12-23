import { showFormattedDate } from "./utils";

export function generateLoaderTemplate() {
  return `<div class="loader" role="status" aria-label="Memuat"></div>`;
}

export function generateLoaderAbsoluteTemplate() {
  return `<div class="loader loader-absolute" role="status" aria-label="Memuat"></div>`;
}

export function generateBookmarkControlsTemplate() {
  return `
    <div class="bookmark-controls d-flex flex-wrap align-items-center gap-3">
      <div class="sort-controls">
        <label for="sort-select" style="font-weight: 600; color: var(--gray-700);">
          <i class="fas fa-sort-amount-down" aria-hidden="true"></i> Urutkan:
        </label>
        <select id="sort-select" class="form-select">
          <option value="newest_desc">Terbaru</option>
          <option value="oldest_desc">Terlama</option>
          <option value="name_asc">Nama (A-Z)</option>
          <option value="name_desc">Nama (Z-A)</option>
          <option value="savedAt_desc">Terakhir Disimpan</option>
        </select>
      </div>
      
      <div class="quick-filters">
        <div class="btn-group" role="group" aria-label="Filter cepat">
          <button type="button" class="btn btn-outline btn-sm" data-sort="newest">
            <i class="fas fa-fire" aria-hidden="true"></i> Terbaru
          </button>
          <button type="button" class="btn btn-outline btn-sm" data-sort="savedAt">
            <i class="fas fa-history" aria-hidden="true"></i> Terakhir Disimpan
          </button>
          <button type="button" class="btn btn-outline btn-sm" data-sort="name">
            <i class="fas fa-font" aria-hidden="true"></i> Nama
          </button>
        </div>
      </div>
    </div>
  `;
}

export function generateUnauthenticatedNavigationListTemplate() {
  return `
    <li><a id="login-button" href="#/login">Login</a></li>
    <li><a id="register-button" href="#/register">Register</a></li>
  `;
}

export function generateMainNavigationListTemplate() {
  return `
    <li><a id="report-list-button" class="report-list-button" href="#/">Daftar Story</a></li>
    <li><a id="bookmark-button" class="bookmark-button" href="#/bookmark">Story Tersimpan</a></li>
  `;
}

export function generateSaveStoryButtonTemplate() {
  return `
    <button id="detail-save" class="btn btn-warning" aria-label="Simpan Story ini ke daftar favorit">
      Simpan Story <i class="far fa-bookmark" aria-hidden="true"></i>
    </button>
  `;
}

export function generateRemoveStoryButtonTemplate() {
  return `
    <button id="detail-remove" class="btn btn-primary" aria-label="Hapus Story dari daftar tersimpan">
      Tersimpan <i class="fas fa-bookmark" aria-hidden="true"></i>
    </button>
  `;
}

export function generateAuthenticatedNavigationListTemplate() {
  return `
    <li id="push-notification-tools" class="push-notification-tools">
      <span class="notification-loading" style="color: #999; font-size: 12px;">
        <i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Loading...
      </span>
    </li> 
    <li><a id="new-report-button" class="btn new-report-button" href="#/new">Buat Story <i class="fas fa-plus" aria-hidden="true"></i></a></li>
    <li><a id="logout-button" class="logout-button" href="#/logout"><i class="fas fa-sign-out-alt" aria-hidden="true"></i> Logout</a></li>
  `;
}

export function generateStoryItemTemplate({
  id,
  name,
  description,
  photoUrl,
  createdAt,
  location,
}) {
  const locationText = location ? location.placeName : "Lokasi tidak tersedia";
  const truncatedDescription = description.length > 120 
    ? `${description.substring(0, 120)}...` 
    : description;

  return `
    <a href="#/stories/${id}" class="story-item" style="view-transition-name: story-${id};">
      <div class="story-item__image-container">
        <img 
          class="story-item__image" 
          data-src="${photoUrl}" 
          src="/favicon.png" 
          alt="Foto story dari ${name}"
          loading="lazy"
          onerror="this.src='/favicon.png'"
        >
        <div class="story-item__overlay">
          <i class="fas fa-eye" aria-hidden="true"></i>
          <span class="visually-hidden">Lihat detail story</span>
        </div>
      </div>
      <div class="story-item__content">
        <h2 class="story-item__name">
          <i class="fas fa-feather-alt" aria-hidden="true"></i> ${name}
        </h2>
        <p class="story-item__description">${truncatedDescription}</p>
        <div class="story-item__meta">
          <p class="story-item__location">
            <i class="fas fa-map-marker-alt" aria-hidden="true"></i> ${locationText}
          </p>
          <p class="story-item__date">
            <i class="fas fa-calendar-alt" aria-hidden="true"></i> ${showFormattedDate(createdAt, "id-ID")}
          </p>
        </div>
      </div>
    </a>
  `;
}

export function generateStoryListEmptyTemplate() {
  return `
    <div id="story-list-empty" class="story-list__empty" role="status">
      <h2>Tidak ada Story yang tersedia</h2>
    </div>
  `;
}

export function generateStoryListErrorTemplate(message) {
  return `
    <div id="story-list-error" class="story-list__error" role="alert">
      <h2>Terjadi kesalahan saat mengambil daftar Story</h2>
      <p>${message || "Gunakan jaringan lain atau laporkan error ini."}</p>
    </div>
  `;
}

export function generateStoryDetailTemplate({
  title,
  description,
  photoUrl,
  createdAt,
  location,
}) {
  return `
    <div class="story-detail__layout container">
      <div class="story-detail__main-content">
        <article class="story-detail__article">
          <div class="story-detail__image-section">
            <img class="story-detail__image" src="${photoUrl}" alt="Foto Story: ${title}">
          </div>
          
          <div class="story-detail__info-section">
            <h1 class="story-detail__title">${title}</h1>
            <p class="story-detail__description">${description}</p>
            
            <div class="story-detail__meta" role="list">
              <div class="story-detail__meta-item" role="listitem">
                <i class="fas fa-calendar-alt" aria-hidden="true"></i>
                <div class="story-detail__meta-content">
                  <strong>Dibuat pada:</strong>
                  <span>${showFormattedDate(createdAt, "id-ID")}</span>
                </div>
              </div>
              
              ${location ? `
                <div class="story-detail__meta-item" role="listitem">
                  <i class="fas fa-map-marker-alt" aria-hidden="true"></i>
                  <div class="story-detail__meta-content">
                    <strong>Lokasi:</strong>
                    <span>${location.placeName}</span>
                  </div>
                </div>
                
                <div class="story-detail__meta-item" role="listitem">
                  <i class="fas fa-globe" aria-hidden="true"></i>
                  <div class="story-detail__meta-content">
                    <strong>Koordinat:</strong>
                    <span>${location.latitude}, ${location.longitude}</span>
                  </div>
                </div>
              ` : ""}
            </div>
            <div id="save-actions-container" class="story-detail__actions"></div>
          </div>
        </article>
      </div>
      
      ${location ? `
        <section class="story-detail__map-section">
          <h2><i class="fas fa-map" aria-hidden="true"></i> Peta Lokasi</h2>
          <div id="map" class="story-detail__map" aria-label="Peta lokasi story"></div>
        </section>
      ` : ""}
    </div>
  `;
}

export function generateStoryDetailErrorTemplate(message) {
  return `
    <div id="story-detail-error" class="story-detail__error" role="alert">
      <h2>Terjadi kesalahan saat mengambil detail Story</h2>
      <p>${message || "Gunakan jaringan lain atau laporkan error ini."}</p>
    </div>
  `;
}

export function generateNewPageMapLoading() {
  return `<div id="map-loading-container">${generateLoaderAbsoluteTemplate()}</div>`;
}