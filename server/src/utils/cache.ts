import NodeCache from "node-cache";

const cache = new NodeCache({
  stdTTL: 300,
  checkperiod: 60,
  useClones: false,
});

/** Очищает ключи, начинающиеся с "posts:" */
export const invalidatePostsCache = () => {
  const keys = cache.keys().filter((k) => k.startsWith("posts:"));
  if (keys.length > 0) cache.del(keys);
};

/** Очищает ключи, начинающиеся с "comments:<postId>" */
export const invalidateCommentsCache = (postId: string) => {
  const prefix = `comments:${postId}`;
  const keys = cache.keys().filter((k) => k.startsWith(prefix));
  if (keys.length > 0) cache.del(keys);
};

export default cache;
