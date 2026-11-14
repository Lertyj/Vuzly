import api from "./axios";

export const getIncomingLikesCount = async (): Promise<number> => {
  const { data } = await api.get("/roommate/incoming-count");
  return data.count;
};
export const deleteRoommateProfile = async (): Promise<void> => {
  await api.delete("/roommate/me");
};

export const toggleRoommateStatus = async (isActive: boolean): Promise<any> => {
  const { data } = await api.patch("/roommate/me/status", { isActive });
  return data;
};
