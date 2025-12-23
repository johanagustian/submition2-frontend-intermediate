export default class AboutPage {
  async render() {
    return `
      <main class="container" id="main-content">
        <section>
          <h1>Tentang Aplikasi</h1>
          <p>Aplikasi ini dibuat untuk memenuhi submission Dicoding dengan fokus pada implementasi Single Page Application (SPA), arsitektur Model-View-Presenter (MVP), aksesibilitas, peta interaktif, dan fitur media stream/notifikasi.</p>
          <a href="#/" class="btn">Kembali ke Beranda</a>
        </section>
      </main>
    `;
  }

  async afterRender() {
    // Fungsi ini dibiarkan kosong karena AboutPage adalah halaman statis
    // yang tidak memerlukan:
    // 1. Inisialisasi Presenter dan pengambilan data asinkron.
    // 2. Penyiapan event listener dinamis pada elemen DOM.
    // Seluruh konten sudah siap saat fungsi render() dieksekusi.
  }
}
