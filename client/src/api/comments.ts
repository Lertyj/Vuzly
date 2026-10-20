import api from "./axios";

export interface CommentAuthor {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Comment {
  _id: string;
  post: string;
  author: CommentAuthor;
  text: string;
  isMine?: boolean;
  createdAt: string;
}

export const getComments = async (postId: string): Promise<Comment[]> => {
  const { data } = await api.get(`/posts/${postId}/comments`);
  return data;
};

export const createComment = async (
  postId: string,
  text: string,
): Promise<Comment> => {
  const { data } = await api.post(`/posts/${postId}/comments`, { text });
  return data;
};

export const deleteComment = async (id: string): Promise<void> => {
  await api.delete(`/comments/${id}`);
};
