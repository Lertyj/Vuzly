import api from "./axios";

export interface CommentAuthor {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  username?: string;
  isVerifiedBadge?: boolean;
}

export interface Comment {
  _id: string;
  post: string;
  author: CommentAuthor;
  text: string;
  isMine?: boolean;
  parentId?: string | null;
  createdAt: string;
  likesCount: number; // <-- Добавили
  isLiked?: boolean; // <-- Добавили
}

export const getComments = async (postId: string): Promise<Comment[]> => {
  const { data } = await api.get(`/posts/${postId}/comments`);
  return data;
};

export const createComment = async (
  postId: string,
  text: string,
  parentId?: string | null, // <-- ДОБАВИЛИ
): Promise<Comment> => {
  const { data } = await api.post(`/posts/${postId}/comments`, {
    text,
    parentId,
  });
  return data;
};

export const deleteComment = async (id: string): Promise<void> => {
  await api.delete(`/comments/${id}`);
};
export const toggleCommentLike = async (
  id: string,
): Promise<{ likesCount: number; isLiked: boolean }> => {
  const { data } = await api.post(`/comments/${id}/like`);
  return data;
};

export const editComment = async (
  id: string,
  text: string,
): Promise<Comment> => {
  const { data } = await api.patch(`/comments/${id}`, { text });
  return data;
};
