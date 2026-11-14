import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getPost, Post } from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import CommentSection from "../../components/CommentSection/CommentSection";
import styles from "./PostPage.module.css";
import LoadingScreen from "../../components/LoadingScreen/LoadingScreen";

const PostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [, setCommentsCount] = useState(0);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    getPost(id)
      .then(setPost)
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingScreen />;

  if (notFound || !post) {
    return (
      <div className={styles.page}>
        <div className={styles.minimalHeader}>
          <button onClick={() => navigate(-1)} className={styles.backBtn}>
            <ArrowLeft size={24} color="var(--text-primary)" />
          </button>
          <h1 className={styles.headerTitle}>Пост не найден</h1>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Шапка: Стрелка + Название поста */}
      <div className={styles.minimalHeader}>
        <button onClick={() => navigate(-1)} className={styles.backBtn}>
          <ArrowLeft size={24} color="var(--text-primary)" />
        </button>
        <h1 className={styles.headerTitle}>{post.title}</h1>
      </div>

      {/* Сам пост */}
      <div className={styles.postWrapper}>
        <PostCard
          post={post}
          isDetailedView={true}
          onDelete={() => navigate("/")}
          onUpdate={setPost}
        />
      </div>

      {/* Комментарии */}
      <div className={styles.commentsWrapper}>
        <CommentSection
          postId={post._id}
          onCountChange={(n) => setCommentsCount(n)}
        />
      </div>
    </div>
  );
};

export default PostPage;
