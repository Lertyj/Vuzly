import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUserProfile, toggleFollow, PublicUser } from "../../api/users";
import { getUserPosts, Post } from "../../api/posts";
import { useAuth } from "../../context/AuthContext";
import PostCard from "../../components/PostCard/PostCard";
import styles from "./UserProfile.module.css";
import { MessageSquare } from "lucide-react";
import { startConversation } from "../../api/chat";
import VerifiedBadge from "../../components/VerifiedBadge/VerifiedBadge";
import LoadingScreen from "../../components/LoadingScreen/LoadingScreen";

const UserProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: me } = useAuth();

  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"posts" | "reposts">("posts");

  const handleMessage = async () => {
    if (!profile) return;
    try {
      const conv = await startConversation(profile._id);
      navigate(`/messages/${conv._id}`);
    } catch (err) {}
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);

    Promise.all([getUserProfile(id), getUserPosts(id, activeTab)])
      .then(([u, p]) => {
        setProfile(u);
        setPosts(p);
      })
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id, activeTab]);

  // Если это мой профиль — редиректим на /profile
  useEffect(() => {
    if (profile?.isMe) navigate("/profile", { replace: true });
  }, [profile, navigate]);

  const handleFollow = async () => {
    if (!profile || followLoading) return;
    setFollowLoading(true);
    try {
      const data = await toggleFollow(profile._id);
      setProfile({
        ...profile,
        isFollowing: data.isFollowing,
        followersCount: data.followersCount,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) return <LoadingScreen />;

  if (notFound || !profile) {
    return (
      <div className={styles.page}>
        <div className={styles.empty}>Пользователь не найден</div>
      </div>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={styles.page}>
      {/* ШАПКА ПРОФИЛЯ */}
      <div className={styles.header}>
        <div className={styles.info}>
          <h1 className={styles.name}>
            {profile.name}
            {profile.isVerifiedBadge && <VerifiedBadge size={24} />}
          </h1>
          <p className={styles.email}>@{profile.username}</p>

          {/* ВОТ ТУТ ВЫВОДИМ ОПИСАНИЕ ПРОФИЛЯ */}
          {profile.bio && <p className={styles.bioText}>{profile.bio}</p>}

          <div className={styles.stats}>
            <span className={styles.statBtn}>
              <strong>{posts.length}</strong> постов
            </span>
            <span className={styles.statBtn}>
              <strong>{profile.followersCount}</strong> подписчиков
            </span>
            <span className={styles.statBtn}>
              <strong>{profile.followingCount}</strong> подписок
            </span>
          </div>
        </div>

        <div className={styles.avatar}>
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
            />
          ) : (
            initials
          )}
        </div>
      </div>

      {/* КНОПКИ ДЕЙСТВИЙ */}
      {me && !profile.isMe && (
        <div className={styles.actionsRow}>
          <button
            className={`${styles.editBtn} ${
              profile.isFollowing ? styles.btnFollowing : styles.btnPrimary
            }`}
            onClick={handleFollow}
            disabled={followLoading}
          >
            {profile.isFollowing ? "Отписаться" : "Подписаться"}
          </button>
          <button className={styles.editBtn} onClick={handleMessage}>
            <MessageSquare size={16} /> Написать
          </button>
        </div>
      )}

      {/* ВКЛАДКИ */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "posts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("posts")}
        >
          Посты
        </button>
        <button
          className={`${styles.tab} ${activeTab === "reposts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("reposts")}
        >
          Репосты
        </button>
      </div>

      {/* СПИСОК ПОСТОВ */}
      <div>
        {posts.length === 0 ? (
          <div className={styles.empty}>
            Пользователь пока ничего не публиковал
          </div>
        ) : (
          posts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              onDelete={(id) =>
                setPosts((prev) => prev.filter((post) => post._id !== id))
              }
            />
          ))
        )}
      </div>
    </div>
  );
};

export default UserProfile;
