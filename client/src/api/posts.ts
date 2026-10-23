import api from "./axios";

export type PostCategory = "job" | "food" | "fun" | "teammate";

export interface PostAuthor {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  username: string;
}

export interface Post {
  _id: string;
  title: string;
  description: string;
  category: PostCategory;
  price?: number;
  imageUrl?: string;
  author: PostAuthor;
  isFollowingAuthor?: boolean;
  likesCount: number;
  isLiked: boolean;
  isSaved?: boolean;
  isReposted?: boolean; // <--- ВОТ ЭТА СТРОКА
  commentsCount: number;
  tags?: string[];
  originalPost?: Post | null;
  createdAt: string;
}

export interface CreatePostPayload {
  title: string;
  description: string;
  category: PostCategory;
  price?: number;
  imageUrl?: string;
  tags?: string[];
}

export interface PostFilters {
  category?: PostCategory | "all";
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "new" | "old" | "price_asc" | "price_desc";
  page?: number;
  tags?: string[];
  tag?: string;
}

// Новый тип для ответа с пагинацией
export interface PostsResponse {
  posts: Post[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

export const getPosts = async (
  filters: PostFilters = {},
): Promise<PostsResponse> => {
  const params: Record<string, string> = {};
  if (filters.category && filters.category !== "all")
    params.category = filters.category;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.minPrice !== undefined)
    params.minPrice = String(filters.minPrice);
  if (filters.maxPrice !== undefined)
    params.maxPrice = String(filters.maxPrice);
  if (filters.sort) params.sort = filters.sort;
  if (filters.page) params.page = String(filters.page);
  if (filters.tag) params.tag = filters.tag;
  const { data } = await api.get("/posts", { params });
  return data;
};

export const getFollowingPosts = async (
  filters: PostFilters = {},
): Promise<PostsResponse> => {
  const params: Record<string, string> = {};
  if (filters.category && filters.category !== "all")
    params.category = filters.category;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.minPrice !== undefined)
    params.minPrice = String(filters.minPrice);
  if (filters.maxPrice !== undefined)
    params.maxPrice = String(filters.maxPrice);
  if (filters.sort) params.sort = filters.sort;
  if (filters.page) params.page = String(filters.page);

  const { data } = await api.get("/posts/following", { params });
  return data;
};
export const getMyPosts = async (
  type: "posts" | "reposts" = "posts",
): Promise<Post[]> => {
  const { data } = await api.get("/posts/mine", { params: { type } });
  return data;
};

export const getUserPosts = async (
  userId: string,
  type: "posts" | "reposts" = "posts",
): Promise<Post[]> => {
  const { data } = await api.get(`/posts/user/${userId}`, { params: { type } });
  return data;
};

export const getPost = async (id: string): Promise<Post> => {
  const { data } = await api.get(`/posts/${id}`);
  return data;
};

export const createPost = async (payload: CreatePostPayload): Promise<Post> => {
  const { data } = await api.post("/posts", payload);
  return data;
};

export const updatePost = async (
  id: string,
  payload: Partial<CreatePostPayload>,
): Promise<Post> => {
  const { data } = await api.patch(`/posts/${id}`, payload);
  return data;
};

export const deletePost = async (id: string): Promise<void> => {
  await api.delete(`/posts/${id}`);
};

export const likePost = async (
  id: string,
): Promise<{ likesCount: number; isLiked: boolean }> => {
  const { data } = await api.post(`/posts/${id}/like`);
  return data;
};

export const CATEGORY_LABELS: Record<PostCategory | "all", string> = {
  all: "Все",
  job: "Работа",
  food: "Еда",
  fun: "Развлечения",
  teammate: "Тиммейты",
};
export const getRecommendedPosts = async (): Promise<PostsResponse> => {
  const { data } = await api.get("/posts/recommended");
  return data;
};
export const repostPost = async (
  id: string,
): Promise<{ isReposted: boolean }> => {
  const { data } = await api.post(`/posts/${id}/repost`);
  return data;
};
