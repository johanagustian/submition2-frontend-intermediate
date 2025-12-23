const DATABASE_NAME = "dicoding-story-db";
const DATABASE_VERSION = 2; 
const OBJECT_STORE_NAME = "stories";
const PENDING_STORIES_STORE = "pending_stories";

const Database = {
  _db: null,
  _isInitialized: false,

  async init() {
    if (this._isInitialized && this._db) {
      return this._db;
    }

    return new Promise((resolve, reject) => {
      const openRequest = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

      openRequest.onerror = (event) => {
        console.error("Failed to open IndexedDB:", event.target.error);
        reject(event.target.error);
      };

      openRequest.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(OBJECT_STORE_NAME)) {
          const storyStore = db.createObjectStore(OBJECT_STORE_NAME, { 
            keyPath: "id" 
          });

          storyStore.createIndex("createdAt", "createdAt", { unique: false });
          storyStore.createIndex("name", "name", { unique: false });
          console.log("Object store 'stories' created");
        }

        if (!db.objectStoreNames.contains(PENDING_STORIES_STORE)) {
          const pendingStore = db.createObjectStore(PENDING_STORIES_STORE, { 
            keyPath: "localId",
            autoIncrement: true 
          });
          pendingStore.createIndex("status", "status", { unique: false });
          pendingStore.createIndex("createdAt", "createdAt", { unique: false });
          console.log("Object store 'pending_stories' created");
        }
      };

      openRequest.onsuccess = (event) => {
        this._db = event.target.result;
        this._isInitialized = true;
        
        this._db.onversionchange = () => {
          console.log("Database version changed, closing connection");
          this._db.close();
          this._isInitialized = false;
        };
        
        console.log("✅ IndexedDB initialized successfully");
        resolve(this._db);
      };
    });
  },

  async _getDb() {
    if (!this._isInitialized || !this._db) {
      await this.init();
    }
    return this._db;
  },

  async putStory(story) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([OBJECT_STORE_NAME], "readwrite");
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      
      const storyToSave = {
        ...story,
        savedAt: new Date().toISOString(),
        isBookmarked: true
      };
      
      const request = objectStore.put(storyToSave);

      request.onsuccess = () => {
        console.log("✅ Story saved to IndexedDB:", story.id);
        resolve(storyToSave);
      };
      
      request.onerror = (event) => {
        console.error("❌ Failed to save story:", event.target.error);
        reject(event.target.error);
      };
    });
  },

  async getAllStories(options = {}) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([OBJECT_STORE_NAME], "readonly");
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      const request = objectStore.getAll();

      request.onsuccess = () => {
        let stories = request.result;
        
        if (options.sortBy) {
          stories = this._sortStories(stories, options.sortBy, options.sortOrder);
        }
        
        if (options.filter) {
          stories = this._filterStories(stories, options.filter);
        }
        
        console.log(`✅ Retrieved ${stories.length} stories from IndexedDB`);
        resolve(stories);
      };
      
      request.onerror = (event) => {
        console.error("❌ Failed to get stories:", event.target.error);
        reject(event.target.error);
      };
    });
  },

  async getStoryById(id) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([OBJECT_STORE_NAME], "readonly");
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      const request = objectStore.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = (event) => reject(event.target.error);
    });
  },

  async removeStory(id) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([OBJECT_STORE_NAME], "readwrite");
      const objectStore = transaction.objectStore(OBJECT_STORE_NAME);
      const request = objectStore.delete(id);

      request.onsuccess = () => {
        console.log("✅ Story removed from IndexedDB:", id);
        resolve();
      };
      
      request.onerror = (event) => {
        console.error("❌ Failed to remove story:", event.target.error);
        reject(event.target.error);
      };
    });
  },

  _sortStories(stories, sortBy = "newest", sortOrder = "desc") {
    const sorted = [...stories];
    
    switch (sortBy) {
      case "newest":
        sorted.sort((a, b) => 
          sortOrder === "desc" 
            ? new Date(b.createdAt) - new Date(a.createdAt)
            : new Date(a.createdAt) - new Date(b.createdAt)
        );
        break;
        
      case "oldest":
        sorted.sort((a, b) => 
          sortOrder === "desc"
            ? new Date(a.createdAt) - new Date(b.createdAt)
            : new Date(b.createdAt) - new Date(a.createdAt)
        );
        break;
        
      case "name":
        sorted.sort((a, b) => 
          sortOrder === "desc"
            ? b.name.localeCompare(a.name)
            : a.name.localeCompare(b.name)
        );
        break;
        
      case "savedAt":
        sorted.sort((a, b) => 
          sortOrder === "desc"
            ? new Date(b.savedAt) - new Date(a.savedAt)
            : new Date(a.savedAt) - new Date(b.savedAt)
        );
        break;
    }
    
    return sorted;
  },

  _filterStories(stories, filter) {
    const { searchQuery, startDate, endDate } = filter;
    
    return stories.filter(story => {
      let matches = true;
      
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        matches = matches && (
          story.name.toLowerCase().includes(query) ||
          story.description.toLowerCase().includes(query)
        );
      }
      
      if (startDate) {
        const storyDate = new Date(story.createdAt);
        matches = matches && (storyDate >= new Date(startDate));
      }
      
      if (endDate) {
        const storyDate = new Date(story.createdAt);
        matches = matches && (storyDate <= new Date(endDate));
      }
      
      return matches;
    });
  },

  async savePendingStory(storyData) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([PENDING_STORIES_STORE], "readwrite");
      const objectStore = transaction.objectStore(PENDING_STORIES_STORE);
      
      const pendingStory = {
        ...storyData,
        status: "pending",
        createdAt: new Date().toISOString(),
        attempts: 0,
        lastAttempt: null
      };
      
      const request = objectStore.add(pendingStory);

      request.onsuccess = () => {
        console.log("✅ Story saved as pending (offline):", request.result);
        resolve(request.result);
      };
      
      request.onerror = (event) => {
        console.error("❌ Failed to save pending story:", event.target.error);
        reject(event.target.error);
      };
    });
  },

  async getPendingStories() {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([PENDING_STORIES_STORE], "readonly");
      const objectStore = transaction.objectStore(PENDING_STORIES_STORE);
      const request = objectStore.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = (event) => reject(event.target.error);
    });
  },

  async updatePendingStory(localId, updates) {
    const db = await this._getDb();
    return new Promise(async (resolve, reject) => {
      const transaction = db.transaction([PENDING_STORIES_STORE], "readwrite");
      const objectStore = transaction.objectStore(PENDING_STORIES_STORE);
      
      const getRequest = objectStore.get(localId);
      
      getRequest.onsuccess = () => {
        const story = getRequest.result;
        if (!story) {
          reject(new Error("Story not found"));
          return;
        }
        
        const updatedStory = {
          ...story,
          ...updates,
          lastAttempt: new Date().toISOString(),
          attempts: (story.attempts || 0) + 1
        };
        
        const updateRequest = objectStore.put(updatedStory);
        
        updateRequest.onsuccess = () => {
          console.log("✅ Pending story updated:", localId);
          resolve(updatedStory);
        };
        
        updateRequest.onerror = (event) => {
          console.error("❌ Failed to update pending story:", event.target.error);
          reject(event.target.error);
        };
      };
      
      getRequest.onerror = (event) => reject(event.target.error);
    });
  },

  async removePendingStory(localId) {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([PENDING_STORIES_STORE], "readwrite");
      const objectStore = transaction.objectStore(PENDING_STORIES_STORE);
      const request = objectStore.delete(localId);

      request.onsuccess = () => {
        console.log("✅ Pending story removed after sync:", localId);
        resolve();
      };
      
      request.onerror = (event) => {
        console.error("❌ Failed to remove pending story:", event.target.error);
        reject(event.target.error);
      };
    });
  },

  async isStoryBookmarked(storyId) {
    const story = await this.getStoryById(storyId);
    return !!story;
  },

  async getBookmarkCount() {
    const stories = await this.getAllStories();
    return stories.length;
  },

  async clearAll() {
    const db = await this._getDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(
        [OBJECT_STORE_NAME, PENDING_STORIES_STORE], 
        "readwrite"
      );
      
      const clearPromises = [
        transaction.objectStore(OBJECT_STORE_NAME).clear(),
        transaction.objectStore(PENDING_STORIES_STORE).clear()
      ];
      
      transaction.oncomplete = () => {
        resolve();
      };
      
      transaction.onerror = (event) => {
        console.error("❌ Failed to clear IndexedDB:", event.target.error);
        reject(event.target.error);
      };
    });
  }
};

export default Database;