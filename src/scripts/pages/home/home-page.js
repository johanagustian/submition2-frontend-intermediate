import {
  generateLoaderAbsoluteTemplate,
  generateStoryItemTemplate,
  generateStoryListEmptyTemplate,
  generateStoryListErrorTemplate,
} from "../../templates";
import HomePresenter from "./home-presenter";
import * as CityCareAPI from "../../data/api";
import Swal from "sweetalert2";

export default class HomePage {
  #presenter = null;

  async render() {
    return `
      <section class="container">
        <h1 class="section-title">Daftar Story</h1>
      </section>

      <section class="container">
        <div class="story-list__container">
          <div id="story-list" role="list"></div>
          <div id="story-list-loading-container" role="status"></div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new HomePresenter({
      view: this,
      model: CityCareAPI,
    });

    await this.#presenter.initialGallery();
  }

  populateStoryList(message, stories) {
    if (stories.length <= 0) {
      this.populateStoryListEmpty();
      return;
    }

    const html = stories.reduce((accumulator, story) => {
      return accumulator.concat(generateStoryItemTemplate({ ...story }));
    }, "");

    document.getElementById("story-list").innerHTML = `
      <div class="story-list">${html}</div>
    `;
  }

  populateStoryListEmpty() {
    document.getElementById("story-list").innerHTML =
      generateStoryListEmptyTemplate();
  }

  populateStoryListError(message) {
    Swal.fire({
      icon: "warning",
      title: "Gagal Memuat Story",
      text: message || "Tidak dapat memuat daftar story",
      confirmButtonColor: "#ffc107",
    }).then(() => {
      document.getElementById("story-list").innerHTML =
        generateStoryListErrorTemplate(message);
    });
  }

  showLoading() {
    document.getElementById("story-list-loading-container").innerHTML =
      generateLoaderAbsoluteTemplate();
  }

  hideLoading() {
    document.getElementById("story-list-loading-container").innerHTML = "";
  }
}
