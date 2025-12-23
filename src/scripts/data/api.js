import CONFIG from "../config";
import { getAccessToken } from "../utils/auth";

const ENDPOINTS = {
  REGISTER: `${CONFIG.BASE_URL}/register`,
  LOGIN: `${CONFIG.BASE_URL}/login`,

  ADD_STORY: `${CONFIG.BASE_URL}/stories`,
  GET_ALL_STORIES: (location = 0) =>
    `${CONFIG.BASE_URL}/stories?location=${location}`,
  GET_DETAIL_STORY: (id) => `${CONFIG.BASE_URL}/stories/${id}`, 

  SUBSCRIBE_NOTIF: `${CONFIG.BASE_URL}/notifications/subscribe`,
  UNSUBSCRIBE_NOTIF: `${CONFIG.BASE_URL}/notifications/subscribe`, 
  SEND_STORY_TO_ALL_USER: (storyId) =>
    `${CONFIG.BASE_URL}/stories/${storyId}/notify-all`,
};

export async function getRegistered({ name, email, password }) {
  const data = JSON.stringify({ name, email, password });

  const fetchResponse = await fetch(ENDPOINTS.REGISTER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: data,
  });
  const json = await fetchResponse.json();

  return { ...json, ok: fetchResponse.ok };
}

export async function getLogin({ email, password }) {
  const data = JSON.stringify({ email, password });

  const fetchResponse = await fetch(ENDPOINTS.LOGIN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: data,
  });
  const json = await fetchResponse.json();

  return { ...json, ok: fetchResponse.ok, data: json.loginResult };
}

export async function getAllStories({ location = 1 }) {
  const accessToken = getAccessToken();

  const fetchResponse = await fetch(ENDPOINTS.GET_ALL_STORIES(location), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await fetchResponse.json();

  return { ...json, ok: fetchResponse.ok, data: json.listStory };
}

export async function getStoryById(id) {
  const accessToken = getAccessToken();

  const fetchResponse = await fetch(ENDPOINTS.GET_DETAIL_STORY(id), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = await fetchResponse.json();

  return { ...json, ok: fetchResponse.ok, data: json.story };
}

export async function addNewStory({ description, photo, lat, lon }) {
  const accessToken = getAccessToken();

  const formData = new FormData();
  formData.set("description", description);
  formData.set("photo", photo);
  if (lat) formData.set("lat", lat);
  if (lon) formData.set("lon", lon);

  try {
    const fetchResponse = await fetch(ENDPOINTS.ADD_STORY, {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });
    
    const responseText = await fetchResponse.text();
    let json;
    
    try {
      json = JSON.parse(responseText);
    } catch (e) {
      throw new Error(`Invalid JSON response: ${responseText}`);
    }
    
    return { 
      ...json, 
      ok: fetchResponse.ok, 
      status: fetchResponse.status,
      storyId: json.id || json.storyId 
    };
    
  } catch (error) {
    console.error("addNewStory error:", error);
    return {
      ok: false,
      message: error.message || "Network error",
      error: true
    };
  }
}

export async function subscribePushNotification({ endpoint, keys: { p256dh, auth } }) {
  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('User not authenticated');
  }

  const data = JSON.stringify({
    endpoint,
    keys: { p256dh, auth },
  });

  const fetchResponse = await fetch(`${CONFIG.BASE_URL}/notifications/subscribe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: data,
  });
  
  return fetchResponse;
}

export async function unsubscribePushNotification({ endpoint }) {
  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('User not authenticated');
  }

  const data = JSON.stringify({
    endpoint,
  });

  const fetchResponse = await fetch(`${CONFIG.BASE_URL}/notifications/subscribe`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: data,
  });
  
  return fetchResponse;
}

export async function sendStoryToAllUserViaNotification(storyId) {
  const accessToken = getAccessToken();

  console.log('Sending formatted notification for story:', storyId);
  
  try {
    const storyResponse = await fetch(`${CONFIG.BASE_URL}/stories/${storyId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    let storyName = 'Pengguna';
    let storyDescription = '';
    
    if (storyResponse.ok) {
      const storyJson = await storyResponse.json();
      if (storyJson.story) {
        storyName = storyJson.story.name || 'Pengguna';
        storyDescription = storyJson.story.description || '';
      }
    }
    
    const notificationPayload = 
      `Story Baru dari ${storyName}\n` +
      JSON.stringify({
        title: `Story dari ${storyName}`,
        options: {
          body: storyDescription 
            ? `"${storyDescription.substring(0, 80)}..."`
            : `${storyName} telah membuat story baru`,
          data: {
            id: storyId,
            name: storyName,
            description: storyDescription,
            timestamp: new Date().toISOString()
          }
        }
      });
    
    const fetchResponse = await fetch(ENDPOINTS.SEND_STORY_TO_ALL_USER(storyId), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "text/plain", 
      },
      body: notificationPayload,
    });
    
    const responseText = await fetchResponse.text();
    console.log('Notification response:', responseText);
    
    return { 
      ok: fetchResponse.ok,
      status: fetchResponse.status,
      message: responseText
    };
    
  } catch (error) {
    console.error('Error sending notification:', error);
    return {
      ok: false,
      message: error.message || 'Network error',
      error: true
    };
  }
}
