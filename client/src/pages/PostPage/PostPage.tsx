import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getPost, Post } from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import CommentSection from "../../components/CommentSection/CommentSection";
import styles from "./PostPage.module.css";

const PostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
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

  if (loading) return <div className={styles.loading}>Загрузка...</div>;
  if (notFound || !post) {
    return (
      <div className={styles.page}>
        <Link to="/" className={styles.back}>
          <ArrowLeft size={16} /> Назад
        </Link>
        <div className={styles.notFound}>Пост не найден</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <ArrowLeft size={16} /> Назад к ленте
      </Link>

      <PostCard
        post={post}
        onDelete={() => window.history.back()}
        onUpdate={setPost}
      />

      <div className={styles.card}>
        <CommentSection
          postId={post._id}
          onCountChange={(n) => setCommentsCount(n)}
        />
      </div>
    </div>
  );
};

export default PostPage;
