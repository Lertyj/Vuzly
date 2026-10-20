import React, { useEffect, useState } from "react";
import { getSavedPosts } from "../../api/saved";
import { Post } from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import { Bookmark } from "lucide-react";

const SavedPosts = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSavedPosts()
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Колбэк, который срабатывает при клике на закладку
  const handleSaveToggle = (id: string, isSaved: boolean) => {
    if (!isSaved) {
      // Если пост убрали из избранного — убираем его с экрана
      setPosts((prev) => prev.filter((x) => x._id !== id));
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>
        Сохранённые
      </h1>
      {loading ? (
        <div>Загрузка...</div>
      ) : posts.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: 40,
            color: "var( --text-tertiary)",
          }}
        >
          <Bookmark size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
          <p>Вы пока ничего не сохранили</p>
        </div>
      ) : (
        posts.map((p) => (
          <PostCard
            key={p._id}
            post={p}
            onDelete={() =>
              setPosts((prev) => prev.filter((x) => x._id !== p._id))
            }
            onSaveToggle={handleSaveToggle} // <-- ГЛАВНОЕ: передаем колбэк
          />
        ))
      )}
    </div>
  );
};
export default SavedPosts;
