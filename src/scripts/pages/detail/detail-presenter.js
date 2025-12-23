import { storyMapper } from "../../data/api-mapper";
import Database from "../../data/database";
import Swal from "sweetalert2";

export default class StoryDetailPresenter {
  #storyId;
  #view;
  #apiModel;
  #storyData;

  constructor(storyId, { view, apiModel }) {
    this.#storyId = storyId;
    this.#view = view;
    this.#apiModel = apiModel;
    this.#storyData = null;
  }

  async showStoryDetail() {
    try {
      if (!this.#storyId) return;

      const response = await this.#apiModel.getStoryById(this.#storyId);

      if (!response.ok) {
        this.#view.populateStoryDetailError(
          response.message || "Gagal memuat story"
        );
        return;
      }

      const story = await storyMapper(response.data);
      this.#storyData = story;
      this.#view.populateStoryDetail(response.message, story);

      if (story.lat && story.lon) {
        await this.#view.initialMap(story.lat, story.lon, story);
      }

      await this.initSaveStoryAction();
    } catch (error) {
      this.#view.populateStoryDetailError(
        error.message || "Terjadi kesalahan tak terduga"
      );
    }
  }

  async initSaveStoryAction() {
    const isStorySaved = !!(await Database.getStoryById(this.#storyId));

    if (isStorySaved) {
      this.#view.displayRemoveButton(() => this.#removeStory());
    } else {
      this.#view.displaySaveButton(() => this.#saveStory());
    }
  }

  async #saveStory() {
    try {
      if (!this.#storyData) {
        throw new Error("Data Story belum dimuat, tidak bisa disimpan.");
      }

      await Database.putStory(this.#storyData);
      Swal.fire("Berhasil!", "Story berhasil disimpan.", "success");
      this.initSaveStoryAction();
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    }
  }

  async #removeStory() {
    try {
      await Database.removeStory(this.#storyId);
      Swal.fire("Berhasil!", "Story dibuang dari daftar tersimpan.", "info");
      this.initSaveStoryAction();
    } catch (error) {
      Swal.fire("Gagal!", error.message, "error");
    }
  }
}
