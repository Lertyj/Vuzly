import axios from "axios";

export const getCoordinates = async (address: string) => {
  try {
    const response = await axios.get("https://geocode-maps.yandex.ru/v1", {
      params: {
        apikey: process.env.YANDEX_GEOCODER_API_KEY,
        geocode: address,
        format: "json",
      },
    });

    const members = response.data.response.GeoObjectCollection.featureMember;
    if (members.length > 0) {
      const pos = members[0].GeoObject.Point.pos.split(" ");
      // ВАЖНО: Геокодер возвращает [долгота, широта], а для карт обычно нужно [широта, долгота]
      return { lat: parseFloat(pos[1]), lng: parseFloat(pos[0]) };
    }
    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
};
