import LoginPresenter from "./login-presenter";
import Swal from "sweetalert2";

import * as CityCareAPI from "../../../data/api";
import * as AuthModel from "../../../utils/auth";


export default class LoginPage {
  #presenter = null;

  async render() {
    return `
      <section class="login-container container">
        <article class="form-container">
          <h1 class="form-title">Masuk Akun</h1>

          <form id="login-form" class="form-content">
            <div class="form-control">
              <label for="email-input" class="form-label">Email</label>
              <input id="email-input" type="email" name="email" placeholder="Contoh: nama@email.com" required>
            </div>
            <div class="form-control">
              <label for="password-input" class="form-label">Password</label>
              <input id="password-input" type="password" name="password" placeholder="Masukkan password Anda" required minlength="8">
            </div>
            <div class="form-buttons">
              <span id="submit-button-container">
                <button class="btn" type="submit">Masuk</button>
              </span>
              <p class="mt-2">Belum punya akun? <a href="#/register">Daftar</a></p>
            </div>
          </form>
        </article>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new LoginPresenter({
      view: this,
      model: CityCareAPI,
      authModel: AuthModel,
    });

    this.#setupForm();
  }

  #setupForm() {
    document
      .getElementById("login-form")
      .addEventListener("submit", async (event) => {
        event.preventDefault();

        const data = {
          email: document.getElementById("email-input").value,
          password: document.getElementById("password-input").value,
        };
        await this.#presenter.getLogin(data);
      });
  }

  loginSuccessfully(message) {
    Swal.fire({
      icon: "success",
      title: "Login Berhasil!",
      text: message,
      confirmButtonColor: "#0d6efd",
      timer: 2000,
    }).then(() => {
      location.hash = "/";
    });
  }

  loginFailed(message) {
    Swal.fire({
      icon: "error",
      title: "Login Gagal!",
      text: message || "Terjadi kesalahan saat login",
      confirmButtonColor: "#dc3545",
    });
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
      <button class="btn" type="submit">Masuk</button>
    `;
  }
}
