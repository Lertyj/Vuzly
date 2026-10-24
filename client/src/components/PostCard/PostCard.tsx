import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  MoreVertical,
  Bookmark,
  Repeat,
  Plus,
} from "lucide-react";
import {
  Post,
  CATEGORY_LABELS,
  likePost,
  deletePost,
  repostPost,
} from "../../api/posts";
import { toggleSaved } from "../../api/saved";
import { toggleFollow } from "../../api/users";
import { useAuth } from "../../context/AuthContext";
import EditPostModal from "../EditPostModal/EditPostModal";
import { formatTimeAgo } from "../../utils/timeAgo";
import styles from "./PostCard.module.css";

type Props = {
  post: Post;
  onDelete?: (id: string) => void;
  onUpdate?: (updated: Post) => void;
  onSaveToggle?: (postId: string, isSaved: boolean) => void;
  isDetailedView?: boolean;
};

const categoryClassMap: Record<Post["category"], string> = {
  job: styles.categoryJob,
  food: styles.categoryFood,
  fun: styles.categoryFun,
  teammate: styles.categoryTeammate,
  general: styles.categoryGeneral, // <-- Добавили
};

const PostCard: React.FC<Props> = ({
  post,
  onDelete,
  onUpdate,
  onSaveToggle,
  isDetailedView,
}) => {
  const { user } = useAuth();
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeLoading, setLikeLoading] = useState(false);

  const [isSaved, setIsSaved] = useState(post.isSaved || false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [isReposted, setIsReposted] = useState(post.isReposted || false);

  const [isFollowing, setIsFollowing] = useState(
    post.isFollowingAuthor || false,
  );
  const [followLoading, setFollowLoading] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canManage = user?._id === post.author?._id || user?.role === "admin";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleFollow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || followLoading || isFollowing) return;
    setFollowLoading(true);
    try {
      const data = await toggleFollow(post.author._id);
      setIsFollowing(data.isFollowing);
    } catch (err) {
      console.error(err);
    } finally {
      setFollowLoading(false);
    }
  };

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
    } catch (err) {
      console.error(err);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deletePost(post._id);
      onDelete?.(post._id);
    } catch (err) {}
    setMenuOpen(false);
  };

  const handleRepost = async () => {
    if (!user) return;
    try {
      const targetId = post.originalPost ? post.originalPost._id : post._id;
      const data = await repostPost(targetId);
      setIsReposted(data.isReposted);
    } catch (err) {
      console.error(err);
    }
  };

  const initials = (name?: string) => (name ? name[0].toUpperCase() : "?");

  const Avatar = () => (
    <div className={styles.avatarWrapper}>
      <Link to={`/profile/${post.author?._id}`}>
        <div className={styles.avatar}>
          {post.author?.avatarUrl ? (
            <img src={post.author.avatarUrl} alt={post.author.name} />
          ) : (
            initials(post.author?.name)
          )}
        </div>
      </Link>
      {user && !canManage && !isFollowing && (
        <button
          className={styles.followBtn}
          onClick={handleFollow}
          disabled={followLoading}
        >
          <Plus size={16} strokeWidth={3} />
        </button>
      )}
    </div>
  );

  const Menu = () => {
    if (!canManage) return null;
    return (
      <div className={styles.menuWrap} ref={menuRef}>
        <button
          className={styles.menuBtn}
          onClick={() => setMenuOpen((v) => !v)}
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
    );
  };

  // Блок с ценой/зарплатой/скидкой в зависимости от категории
  const PriceDisplay = () => {
    if (post.category === "job" && (post.salaryMin || post.salaryMax)) {
      return (
        <span className={styles.price}>
          {post.salaryMin ? `от ${post.salaryMin}` : ""}{" "}
          {post.salaryMax ? `до ${post.salaryMax}` : ""} Br
        </span>
      );
    }
    if (post.category === "food" && post.discount) {
      return (
        <span className={styles.price} style={{ color: "var(--accent)" }}>
          Скидка: {post.discount}
        </span>
      );
    }
    if (post.category === "fun" && post.discount) {
      return (
        <span className={styles.price} style={{ color: "var(--accent)" }}>
          Скидка: {post.discount}
        </span>
      );
    }
    if (post.category === "general" && post.price) {
      return <span className={styles.price}>{post.price} Br</span>;
    }
    return null;
  };

  const Actions = () => (
    <div className={styles.actions}>
      <div className={styles.leftActions}>
        <button
          className={`${styles.actionBtn} ${isLiked ? styles.likeActive : ""}`}
          onClick={handleLike}
        >
          <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
          <span>{likesCount > 0 ? likesCount : ""}</span>
        </button>
        <Link to={`/post/${post._id}`} className={styles.actionBtn}>
          <MessageCircle size={18} />
          <span>{post.commentsCount > 0 ? post.commentsCount : ""}</span>
        </Link>
        <button
          className={`${styles.actionBtn} ${isReposted ? styles.repostActive : ""}`}
          onClick={handleRepost}
        >
          <Repeat size={18} />
        </button>
      </div>
      <div className={styles.rightActions}>
        <button
          className={`${styles.actionBtn} ${isSaved ? styles.saveActive : ""}`}
          onClick={handleSave}
        >
          <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
        </button>
      </div>
    </div>
  );

  // ==========================================
  // ВЕРСТКА ДЛЯ СТРАНИЦЫ ПОСТА (isDetailedView)
  // ==========================================
  if (isDetailedView) {
    return (
      <>
        <div className={styles.postDetailed}>
          <div className={styles.headerDetailed}>
            <Avatar />
            <div className={styles.headInfo}>
              <Link
                to={`/profile/${post.author?._id}`}
                className={styles.authorName}
              >
                {post.author?.username || post.author?.name || "Аноним"}
              </Link>
              <span className={styles.time}>
                {formatTimeAgo(post.createdAt)}
              </span>
            </div>
            <Menu />
          </div>

          <div className={styles.contentDetailed}>
            <p className={styles.descriptionDetailed}>{post.description}</p>
            {post.imageUrl && (
              <img
                src={post.imageUrl}
                alt={post.title}
                className={styles.imageDetailed}
              />
            )}
            <div className={styles.tagsAndPrice}>
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <PriceDisplay />
                {/* ВЫВОД АДРЕСА */}
                {post.address && (
                  <a
                    href={`https://yandex.ru/maps/?text=${encodeURIComponent(post.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.addressLink}
                  >
                    📍 {post.address}
                  </a>
                )}
              </div>

              {post.tags && post.tags.length > 0 && (
                <div className={styles.tags}>
                  {post.tags.map((tag) => (
                    <span key={tag} className={styles.tag}>
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.actionsDetailed}>
            <Actions />
          </div>
        </div>
        {editOpen && (
          <EditPostModal
            post={post}
            onClose={() => setEditOpen(false)}
            onSaved={(u) => {
              onUpdate?.(u);
              setEditOpen(false);
            }}
          />
        )}
      </>
    );
  }

  // ==========================================
  // ВЕРСТКА ДЛЯ ЛЕНТЫ (!isDetailedView)
  // ==========================================
  return (
    <>
      <div className={styles.post}>
        <div className={styles.leftCol}>
          <Avatar />
        </div>
        <div className={styles.rightCol}>
          <div className={styles.header}>
            <div className={styles.headInfo}>
              <Link
                to={`/profile/${post.author?._id}`}
                className={styles.authorName}
              >
                {post.author?.username || post.author?.name || "Аноним"}
              </Link>
              <span className={styles.time}>
                {formatTimeAgo(post.createdAt)}
              </span>
            </div>
            <Menu />
          </div>

          <Link to={`/post/${post._id}`} className={styles.contentLink}>
            <h3 className={styles.title}>{post.title}</h3>
            <p className={styles.description}>{post.description}</p>
            {post.imageUrl && (
              <img
                src={post.imageUrl}
                alt={post.title}
                className={styles.image}
              />
            )}
          </Link>
          <div className={styles.tagsAndPrice}>
            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <PriceDisplay />

              {/* ВОТ ОН, АДРЕС В ЛЕНТЕ */}
              {post.address && (
                <a
                  href={`https://yandex.ru/maps/?text=${encodeURIComponent(post.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.addressLink}
                >
                  📍 {post.address}
                </a>
              )}
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className={styles.tags}>
                {post.tags.map((tag) => (
                  <span key={tag} className={styles.tag}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <Actions />
        </div>
      </div>
      {editOpen && (
        <EditPostModal
          post={post}
          onClose={() => setEditOpen(false)}
          onSaved={(u) => {
            onUpdate?.(u);
            setEditOpen(false);
          }}
        />
      )}
    </>
  );
};

export default PostCard;
