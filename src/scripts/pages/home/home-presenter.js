import { storyMapper } from "../../data/api-mapper";

export default class HomePresenter {
  #view;
  #model;

  constructor({ view, model }) {
    this.#view = view;
    this.#model = model;
  }

  async initialGallery() {
    this.#view.showLoading();
    try {
      const response = await this.#model.getAllStories({ location: 1 });

      if (!response.ok) {
        console.error("initialGallery: response:", response);
        this.#view.populateStoryListError(response.message);
        return;
      }

      const storiesWithMappedLocation = await Promise.all(
        response.data.map((story) => storyMapper(story))
      );

      this.#view.populateStoryList(response.message, storiesWithMappedLocation);
    } catch (error) {
      console.error("initialGallery: error:", error);
      this.#view.populateStoryListError(error.message);
    } finally {
      this.#view.hideLoading();
    }
  }
}
