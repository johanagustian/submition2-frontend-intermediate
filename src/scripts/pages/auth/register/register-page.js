import RegisterPresenter from "./register-presenter";
import * as CityCareAPI from "../../../data/api";

export default class RegisterPage {
  #presenter = null;

  async render() {
    return `
      <section class="register-container container">
        <div class="form-container">
          <h1 class="form-title">Daftar Akun</h1>

          <form id="register-form" class="form-content">
            <div class="form-control">
              <label for="name-input" class="form-label">Nama lengkap</label>
              <input id="name-input" type="text" name="name" placeholder="Masukkan nama lengkap Anda" required>
            </div>
            <div class="form-control">
              <label for="email-input" class="form-label">Email</label>
              <input id="email-input" type="email" name="email" placeholder="Contoh: nama@email.com" required>
            </div>
            <div class="form-control">
              <label for="password-input" class="form-label">Password</label>
              <input id="password-input" type="password" name="password" placeholder="Minimal 8 karakter" required minlength="8">
            </div>
            <div class="form-buttons">
              <span id="submit-button-container">
                <button class="btn" type="submit">Daftar akun</button>
              </span>
              <p class="mt-2">Sudah punya akun? <a href="#/login">Masuk</a></p>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new RegisterPresenter({
      view: this,
      model: CityCareAPI,
    });

    this.#setupForm();
  }

  #setupForm() {
    document
      .getElementById("register-form")
      .addEventListener("submit", async (event) => {
        event.preventDefault();

        const data = {
          name: document.getElementById("name-input").value,
          email: document.getElementById("email-input").value,
          password: document.getElementById("password-input").value,
        };
        await this.#presenter.getRegistered(data);
      });
  }

  registeredSuccessfully(message) {
    alert("Pendaftaran berhasil! " + message);
    location.hash = "/login";
  }

  registeredFailed(message) {
    alert("Pendaftaran gagal! " + (message || "Terjadi kesalahan"));
  }

  showSubmitLoadingButton() {
    document.getElementById("submit-button-container").innerHTML = `
      <button class="btn" type="submit" disabled>
        <i class="fas fa-spinner loader-button"></i> Memuat...
      </button>
    `;
  }

  hideSubmitLoadingButton() {
    document.getElementById("submit-button-container").innerHTML = `
      <button class="btn" type="submit">Daftar akun</button>
    `;
  }
}
