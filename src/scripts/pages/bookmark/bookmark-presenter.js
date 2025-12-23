export default class BookmarkPresenter {
  #view;
  #model;
  #currentFilter = {};
  #currentSort = { by: "newest", order: "desc" };

  constructor({ view, model }) {
    this.#view = view;
    this.#model = model;
  }

  async initialGallery() {
    this.#view.showLoading();
    try {
      const stories = await this.#model.getAllStories({
        sortBy: this.#currentSort.by,
        sortOrder: this.#currentSort.order,
        filter: this.#currentFilter
      });
      
      if (stories.length === 0) {
        this.#view.showEmptyState();
      } else {
        this.#view.populateStoryList(stories);
        this.#view.updateStats(stories.length);
      }
    } catch (error) {
      console.error("Failed to load bookmarks:", error);
      this.#view.showError("Gagal memuat story tersimpan.");
    } finally {
      this.#view.hideLoading();
    }
  }

  async applyFilter(filter) {
    this.#currentFilter = { ...this.#currentFilter, ...filter };
    await this.initialGallery();
  }

  async applySort(sortBy, sortOrder = "desc") {
    this.#currentSort = { by: sortBy, order: sortOrder };
    await this.initialGallery();
  }

  async clearFilter() {
    this.#currentFilter = {};
    await this.initialGallery();
  }

  async searchStories(query) {
    await this.applyFilter({ searchQuery: query });
  }

  async filterByDateRange(startDate, endDate) {
    await this.applyFilter({ startDate, endDate });
  }

  async exportBookmarks() {
    try {
      const stories = await this.#model.getAllStories();
      const dataStr = JSON.stringify(stories, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `story-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      return true;
    } catch (error) {
      console.error("Export failed:", error);
      return false;
    }
  }

  async importBookmarks(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        try {
          const stories = JSON.parse(event.target.result);
          let importedCount = 0;
          
          for (const story of stories) {
            if (story.id && story.name && story.description) {
              await this.#model.putStory(story);
              importedCount++;
            }
          }
          
          resolve({
            success: true,
            imported: importedCount,
            total: stories.length
          });
        } catch (error) {
          reject(new Error("File format tidak valid"));
        }
      };
      
      reader.onerror = () => reject(new Error("Gagal membaca file"));
      reader.readAsText(file);
    });
  }
}