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
import ImageModal from "../ImageModal/ImageModal";
import { formatTimeAgo } from "../../utils/timeAgo";
import VerifiedBadge from "../VerifiedBadge/VerifiedBadge";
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
  general: styles.categoryGeneral,
  services: styles.categoryServices,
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

  // Стейт для открытия картинки (храним индекс)
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(
    null,
  );

  const menuRef = useRef<HTMLDivElement>(null);

  const canManage =
    user?._id === post.author?._id ||
    ["admin", "manager"].includes(user?.role || "");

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
            <img
              src={post.author.avatarUrl}
              alt={post.author.name}
              referrerPolicy="no-referrer"
            />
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

  const PriceDisplay = () => {
    const elements = [];

    if (post.category === "job" && (post.salaryMin || post.salaryMax)) {
      elements.push(
        <span key="salary" className={styles.price}>
          {post.salaryMin ? `от ${post.salaryMin}` : ""}{" "}
          {post.salaryMax ? `до ${post.salaryMax}` : ""} Br
        </span>,
      );
    }
    if (post.category === "services" && (post.price || post.budget)) {
      elements.push(
        <span key="service-price" className={styles.price}>
          {post.serviceType === "provide" ? "Цена: " : "Бюджет: "}
          {post.serviceType === "provide" ? post.price : post.budget} Br
        </span>,
      );
    }
    if (post.category === "fun" && post.budget) {
      elements.push(
        <span key="budget" className={styles.price}>
          Бюджет: {post.budget} Br
        </span>,
      );
    }

    if (
      (post.category === "food" || post.category === "fun") &&
      post.discount
    ) {
      elements.push(
        <span
          key="discount"
          className={styles.price}
          style={{ color: "var(--accent)" }}
        >
          Скидка: {post.discount}
        </span>,
      );
    }

    if (post.price && Number(post.price) > 0) {
      elements.push(
        <span key="price" className={styles.price}>
          {post.price} Br
        </span>,
      );
    }

    if (elements.length === 0) return null;
    return (
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {elements}
      </div>
    );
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

  // КАРУСЕЛЬ КАРТИНОК
  const ImageCarousel = () => {
    if (!post.imageUrls || post.imageUrls.length === 0) return null;

    return (
      <div className={styles.carousel}>
        {post.imageUrls.map((url, i) => (
          <img
            key={i}
            src={url}
            alt={`${post.title} - фото ${i + 1}`}
            className={styles.carouselImage}
            onClick={() => setSelectedImageIndex(i)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </div>
    );
  };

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
              {post.category === "services" && (
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--accent)",
                    background: "var(--accent-bg)",
                    padding: "2px 8px",
                    borderRadius: "10px",
                    fontWeight: 600,
                  }}
                >
                  {post.serviceType === "provide" ? "Предоставляю" : "Нуждаюсь"}
                </span>
              )}
              <span className={styles.time}>
                {formatTimeAgo(post.createdAt)}
              </span>
            </div>
            <Menu />
          </div>

          <div className={styles.contentDetailed}>
            <p className={styles.descriptionDetailed}>{post.description}</p>

            {/* ВЫВОДИМ КАРУСЕЛЬ */}
            <ImageCarousel />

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
                {post.nearby && (
                  <span className={styles.nearbyText}>
                    🧭 Рядом с: {post.nearby}
                  </span>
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

        {/* МОДАЛКА ДЛЯ КАРТИНКИ */}
        {selectedImageIndex !== null && post.imageUrls && (
          <ImageModal
            images={post.imageUrls}
            initialIndex={selectedImageIndex}
            onClose={() => setSelectedImageIndex(null)}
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
                {post.author?.isVerifiedBadge && <VerifiedBadge size={15} />}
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
          </Link>

          {/* ВЫВОДИМ КАРУСЕЛЬ (вынес из Link, чтобы клик по фото открывал модалку, а не пост) */}
          <ImageCarousel />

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
              {post.nearby && (
                <span className={styles.nearbyText}>
                  🧭 Рядом с: {post.nearby}
                </span>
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

      {/* МОДАЛКА ДЛЯ КАРТИНКИ */}
      {selectedImageIndex !== null && post.imageUrls && (
        <ImageModal
          images={post.imageUrls}
          initialIndex={selectedImageIndex}
          onClose={() => setSelectedImageIndex(null)}
        />
      )}
    </>
  );
};

export default PostCard;
