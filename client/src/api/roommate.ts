import api from "./axios";

export const getIncomingLikesCount = async (): Promise<number> => {
  const { data } = await api.get("/roommate/incoming-count");
  return data.count;
};
