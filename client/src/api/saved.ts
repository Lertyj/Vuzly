import api from "./axios";
import { Post } from "./posts";

export const getSavedPosts = async (): Promise<Post[]> => {
  const { data } = await api.get("/saved");
  return data;
};

export const toggleSaved = async (
  postId: string,
): Promise<{ isSaved: boolean }> => {
  const { data } = await api.post(`/saved/${postId}`);
  return data;
};
