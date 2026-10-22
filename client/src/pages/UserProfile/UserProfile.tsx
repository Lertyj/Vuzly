import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUserProfile, toggleFollow, PublicUser } from "../../api/users";
import { getUserPosts, Post } from "../../api/posts";
import { useAuth } from "../../context/AuthContext";
import PostCard from "../../components/PostCard/PostCard";
import styles from "./UserProfile.module.css";
import { MessageSquare } from "lucide-react";
import { startConversation } from "../../api/chat";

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
    } catch (err) {
      alert("Не удалось начать диалог");
    }
  };
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);

    Promise.all([getUserProfile(id), getUserPosts(id, activeTab)]) // <-- activeTab
      .then(([u, p]) => {
        setProfile(u);
        setPosts(p);
      })
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id, activeTab]); // <-- activeTab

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

  if (loading) return <div className={styles.loading}>Загрузка...</div>;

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
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.avatar}>
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.name} />
            ) : (
              initials
            )}
          </div>
          <div className={styles.info}>
            <h1 className={styles.name}>{profile.name}</h1>
            <p className={styles.username}>@{profile.username}</p>
          </div>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{posts.length}</span>
            <span className={styles.statLabel}>Постов</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{profile.followersCount}</span>
            <span className={styles.statLabel}>Подписчиков</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{profile.followingCount}</span>
            <span className={styles.statLabel}>Подписок</span>
          </div>
        </div>

        {me && !profile.isMe && (
          <div className={styles.actions}>
            <button
              className={`${styles.btnPrimary} ${
                profile.isFollowing ? styles.btnFollowing : ""
              }`}
              onClick={handleFollow}
              disabled={followLoading}
            >
              {profile.isFollowing ? "Отписаться" : "Подписаться"}
            </button>
            <button
              className={styles.btnPrimary}
              onClick={handleMessage}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <MessageSquare size={18} />
              Написать
            </button>
          </div>
        )}
      </div>

      {/* Табы */}
      <div
        style={{
          display: "flex",
          gap: 20,
          marginBottom: 16,
          borderBottom: "1px solid var(--border-color)",
          paddingBottom: 10,
        }}
      >
        <button
          onClick={() => setActiveTab("posts")}
          style={{
            background: "none",
            border: "none",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: activeTab === "posts" ? 700 : 400,
            color:
              activeTab === "posts"
                ? "var(--text-primary)"
                : "var( --text-tertiary)",
          }}
        >
          Посты
        </button>
        <button
          onClick={() => setActiveTab("reposts")}
          style={{
            background: "none",
            border: "none",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: activeTab === "reposts" ? 700 : 400,
            color:
              activeTab === "reposts"
                ? "var(--text-primary)"
                : "var( --text-tertiary)",
          }}
        >
          Репосты
        </button>
      </div>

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
            } // <--- И ТУТ
          />
        ))
      )}
    </div>
  );
};

export default UserProfile;
