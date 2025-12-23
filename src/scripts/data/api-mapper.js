import Map from "../utils/map";

export async function storyMapper(story) {
  if (!story.lat || !story.lon) {
    return story;
  }

  return {
    ...story,
    location: {
      latitude: story.lat,
      longitude: story.lon,
      placeName: await Map.getPlaceNameByCoordinate(story.lat, story.lon),
    },
  };
}
