import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  MoreVertical,
  Bookmark,
  Repeat,
} from "lucide-react";
import {
  Post,
  CATEGORY_LABELS,
  likePost,
  deletePost,
  repostPost,
} from "../../api/posts";
import { toggleSaved } from "../../api/saved";
import { useAuth } from "../../context/AuthContext";
import EditPostModal from "../EditPostModal/EditPostModal";
import styles from "./PostCard.module.css";

type Props = {
  post: Post;
  onDelete?: (id: string) => void;
  onUpdate?: (updated: Post) => void;
  onSaveToggle?: (postId: string, isSaved: boolean) => void;
};

const categoryClassMap: Record<Post["category"], string> = {
  job: styles.categoryJob,
  food: styles.categoryFood,
  fun: styles.categoryFun,
  teammate: styles.categoryTeammate,
};

const PostCard: React.FC<Props> = ({
  post,
  onDelete,
  onUpdate,
  onSaveToggle,
}) => {
  const { user } = useAuth();

  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeLoading, setLikeLoading] = useState(false);

  const [isSaved, setIsSaved] = useState(post.isSaved || false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Добавили стейт для репоста
  const [isReposted, setIsReposted] = useState(post.isReposted || false);

  const [commentsCount] = useState(post.commentsCount ?? 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAuthor = user?._id === post.author?._id;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLike = async () => {
    if (!user || likeLoading) return;
    setLikeLoading(true);
    try {
      const data = await likePost(post._id);
      setLikesCount(data.likesCount);
      setIsLiked(data.isLiked);
    } catch (err) {
      console.error(err);
    } finally {
      setLikeLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || saveLoading) return;
    setSaveLoading(true);
    try {
      const data = await toggleSaved(post._id);
      setIsSaved(data.isSaved);
      if (onSaveToggle) onSaveToggle(post._id, data.isSaved);
    } catch (err: any) {
      console.error(err);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deletePost(post._id);
      onDelete?.(post._id);
    } catch (err) {
      alert("Не удалось удалить");
    }
    setMenuOpen(false);
  };

  const handleRepost = async () => {
    if (!user) return;
    try {
      // Если это уже репост, то репостим оригинал
      const targetId = post.originalPost ? post.originalPost._id : post._id;
      const data = await repostPost(targetId);
      setIsReposted(data.isReposted);
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <>
      <div className={styles.card}>
        {post.originalPost && (
          <div
            style={{
              fontSize: 13,
              color: "var(--text-secondary)",
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Repeat size={14} /> Репост от{" "}
            <Link
              to={`/profile/${post.originalPost.author._id}`}
              style={{
                fontWeight: 600,
                color: "var(--text-primary)",
                textDecoration: "none",
              }}
            >
              {post.originalPost.author.name}
            </Link>
          </div>
        )}

        <div className={styles.header}>
          <Link to={`/post/${post._id}`} className={styles.titleLink}>
            <h3 className={styles.title}>{post.title}</h3>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className={`${styles.category} ${categoryClassMap[post.category]}`}
            >
              {CATEGORY_LABELS[post.category]}
            </span>

            {isAuthor && (
              <div className={styles.menuWrap} ref={menuRef}>
                <button
                  className={styles.menuBtn}
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="Меню"
                >
                  <MoreVertical size={18} />
                </button>
                {menuOpen && (
                  <div className={styles.menu}>
                    <button
                      className={styles.menuItem}
                      onClick={() => {
                        setEditOpen(true);
                        setMenuOpen(false);
                      }}
                    >
                      Редактировать
                    </button>
                    <button
                      className={`${styles.menuItem} ${styles.menuItemDanger}`}
                      onClick={handleDelete}
                    >
                      Удалить
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {post.imageUrl && (
          <Link to={`/post/${post._id}`}>
            <img
              src={post.imageUrl}
              alt={post.title}
              className={styles.image}
            />
          </Link>
        )}

        <p className={styles.description}>{post.description}</p>

        {/* Теги */}
        {post.tags && post.tags.length > 0 && (
          <div
            style={{
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              marginBottom: 12,
            }}
          >
            {post.tags.map((tag) => (
              <Link key={tag} to={`/?tag=${tag}`} className={styles.tag}>
                #{tag}
              </Link>
            ))}
          </div>
        )}

        <div className={styles.footer}>
          <Link
            to={`/profile/${post.author?._id}`}
            className={styles.authorLink}
          >
            <div className={styles.authorAvatar}>
              {post.author?.avatarUrl ? (
                <img src={post.author.avatarUrl} alt={post.author.name} />
              ) : post.author?.name ? (
                post.author.name[0].toUpperCase()
              ) : (
                "A"
              )}
            </div>
            <span className={styles.authorName}>
              {post.author?.name ?? "Аноним"}
            </span>
            {post.author?.username && (
              <span
                style={{
                  fontSize: "13px",
                  color: "var(--text-tertiary)",
                  marginLeft: "4px",
                }}
              >
                @{post.author.username}
              </span>
            )}
          </Link>

          <div className={styles.footerRight}>
            {post.price ? (
              <span className={styles.price}>{post.price} Br</span>
            ) : null}

            {/* Кнопка Репост */}
            <button
              className={`${styles.actionBtn} ${isReposted ? styles.repostBtnActive : ""}`}
              onClick={handleRepost}
              disabled={!user}
              title={user ? "Сделать репост" : "Войдите, чтобы сделать репост"}
            >
              <Repeat size={18} />
            </button>

            <Link to={`/post/${post._id}`} className={styles.commentsLink}>
              <MessageCircle size={18} />
              <span>{commentsCount}</span>
            </Link>

            <button
              className={`${styles.actionBtn} ${isSaved ? styles.saveBtnActive : ""}`}
              onClick={handleSave}
              disabled={!user || saveLoading}
              title={user ? "Сохранить" : "Войдите, чтобы сохранять"}
            >
              <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
            </button>

            <button
              className={`${styles.actionBtn} ${isLiked ? styles.likeBtnActive : ""}`}
              onClick={handleLike}
              disabled={!user || likeLoading}
              title={user ? "Нравится" : "Войдите, чтобы лайкать"}
            >
              <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
              <span>{likesCount}</span>
            </button>
          </div>
        </div>
      </div>

      {editOpen && (
        <EditPostModal
          post={post}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            onUpdate?.(updated);
            setEditOpen(false);
          }}
        />
      )}
    </>
  );
};

export default PostCard;
