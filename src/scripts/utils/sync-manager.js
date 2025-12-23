import Database from "../data/database";
import { addNewStory } from "../data/api";

class SyncManager {
  constructor() {
    this.isSyncing = false;
    this.syncInterval = 30000;
    this.maxAttempts = 5;
  }

  startAutoSync() {
    if (this.isSyncing) return;
    
    window.addEventListener('online', () => {
      console.log('📶 Device online, starting sync...');
      this.syncPendingStories();
    });
    
    this.syncIntervalId = setInterval(() => {
      if (navigator.onLine) {
        this.syncPendingStories();
      }
    }, this.syncInterval);
    
    setTimeout(() => this.syncPendingStories(), 5000);
    
    console.log('🔄 Auto-sync manager started');
  }

  stopAutoSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
    }
    this.isSyncing = false;
  }

  async syncPendingStories() {
    if (this.isSyncing || !navigator.onLine) return;
    
    this.isSyncing = true;
    
    try {
      const pendingStories = await Database.getPendingStories();
      console.log(`Found ${pendingStories.length} pending stories to sync`);
      
      for (const story of pendingStories) {
        if (story.attempts >= this.maxAttempts) {
          console.log(`Skipping story ${story.localId} - max attempts reached`);
          await Database.removePendingStory(story.localId);
          continue;
        }
        
        try {
          console.log(`Syncing story ${story.localId}...`);
          
          const response = await addNewStory({
            description: story.description,
            photo: story.photo,
            lat: story.lat,
            lon: story.lon
          });
          
          if (response.ok) {
            await Database.removePendingStory(story.localId);
            
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Sync Berhasil', {
                body: `Story "${story.description.substring(0, 30)}..." berhasil di-sync`,
                icon: '/favicon.png'
              });
            }
          } else {
            await Database.updatePendingStory(story.localId, {
              status: 'failed',
              lastError: response.message
            });
          }
        } catch (error) {
          console.error(`Error syncing story ${story.localId}:`, error);
          await Database.updatePendingStory(story.localId, {
            status: 'error',
            lastError: error.message
          });
        }
      }
    } catch (error) {
      console.error('Error in sync process:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async manualSync() {
    return this.syncPendingStories();
  }

  async getSyncStatus() {
    const pendingStories = await Database.getPendingStories();
    const failedStories = pendingStories.filter(s => 
      s.status === 'failed' || s.status === 'error'
    );
    
    return {
      totalPending: pendingStories.length,
      totalFailed: failedStories.length,
      isOnline: navigator.onLine,
      isSyncing: this.isSyncing,
      lastSync: new Date().toISOString()
    };
  }
}

export const initializeQueue = (registration) => {
  console.log('Initializing queue...');
  return true;
};

export const syncReport = async (request, onSuccess = () => {}) => {
  try {
    const response = await fetch(request.clone());
    
    if (response.ok) {
      if (onSuccess) onSuccess(response);
      return response;
    } else {
      const formData = await request.clone().formData();
      
      await Database.savePendingStory({
        description: formData.get('description'),
        photo: formData.get('photo'),
        lat: formData.get('lat') || null,
        lon: formData.get('lon') || null,
        createdAt: new Date().toISOString()
      });
      
      if (onSuccess) onSuccess({ message: "OFFLINE_QUEUED" });
      return { message: "OFFLINE_QUEUED" };
    }
  } catch (error) {
    console.error('Sync report error:', error);
    
    try {
      const formData = await request.clone().formData();
      
      await Database.savePendingStory({
        description: formData.get('description'),
        photo: formData.get('photo'),
        lat: formData.get('lat') || null,
        lon: formData.get('lon') || null,
        createdAt: new Date().toISOString()
      });
      
      if (onSuccess) onSuccess({ message: "OFFLINE_QUEUED" });
      return { message: "OFFLINE_QUEUED" };
    } catch (dbError) {
      console.error('Failed to save to IndexedDB:', dbError);
      throw error;
    }
  }
};

const syncManager = new SyncManager();
export default syncManager;