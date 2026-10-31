import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../api/axios";
import { RoommateProfile } from "../../types/roommate";
import RoommateModal from "../../components/RoommateModal/RoommateModal";
import RoommateSwiper from "../../components/RoommateSwiper/RoommateSwiper";
import {
  User,
  Search,
  Pencil,
  Heart,
  MessageCircle,
  X,
  Check,
} from "lucide-react";
import { startConversation } from "../../api/chat";
import RoommateViewModal from "../../components/RoommateViewModal/RoommateViewModal";
import { useNotifications } from "../../context/NotificationsContext";
import styles from "./Roommate.module.css";

const Roommate = () => {
  const { refreshRoommateCount } = useNotifications();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [viewProfile, setViewProfile] = useState<any>(null);
  // Вкладки: 'my' | 'incoming' | 'matches' | 'swiping'
  const [activeTab, setActiveTab] = useState<string>(
    searchParams.get("tab") || "my",
  );

  const [profile, setProfile] = useState<RoommateProfile | null>(null);
  const [incoming, setIncoming] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [myRes, incomingRes, matchesRes] = await Promise.all([
        api.get("/roommate/me"),
        api.get("/roommate/incoming"),
        api.get("/roommate/matches"),
      ]);
      setProfile(myRes.data);
      setIncoming(incomingRes.data);
      setMatches(matchesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAction = async (
    targetUserId: string,
    action: "accept" | "reject",
  ) => {
    await api.post("/roommate/action", { targetUserId, action });
    fetchData(); // Обновляем списки
    refreshRoommateCount(); // <-- Обновляем красную точку в навбаре
  };

  const handleMessage = async (userId: string) => {
    try {
      const conv = await startConversation(userId);
      navigate(`/messages/${conv._id}`);
    } catch (err) {
      alert("Не удалось открыть чат");
    }
  };

  if (loading) return <div className={styles.loading}>Загрузка...</div>;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Поиск соседа</h1>

      {activeTab !== "swiping" && (
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === "my" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("my")}
          >
            Моя анкета
          </button>
          <button
            className={`${styles.tab} ${activeTab === "incoming" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("incoming")}
          >
            Входящие{" "}
            {incoming.length > 0 && (
              <span className={styles.badge}>{incoming.length}</span>
            )}
          </button>
          <button
            className={`${styles.tab} ${activeTab === "matches" ? styles.tabActive : ""}`}
            onClick={() => setActiveTab("matches")}
          >
            Мэтчи
          </button>
        </div>
      )}

      {activeTab === "my" && (
        <>
          {!profile ? (
            <div className={styles.empty}>
              <User size={48} className={styles.icon} />
              <p>Вы еще не заполнили анкету</p>
              <button
                className={styles.btnPrimary}
                onClick={() => setIsModalOpen(true)}
              >
                Заполнить
              </button>
            </div>
          ) : (
            <div className={styles.card}>
              <img
                src={profile.photoUrl || "/default-avatar.png"}
                className={styles.avatar}
              />
              <h2>
                {profile.firstName} {profile.lastName}
              </h2>
              <p>
                {profile.university} • {profile.course} курс
              </p>
              <div className={styles.actionsRow}>
                <button
                  className={styles.btnPrimary}
                  onClick={() => setActiveTab("swiping")}
                >
                  <Search size={18} /> Искать
                </button>
                <button
                  className={styles.btnIcon}
                  onClick={() => setIsModalOpen(true)}
                >
                  <Pencil size={20} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "incoming" && (
        <div className={styles.list}>
          {incoming.length === 0 ? (
            <p className={styles.emptyText}>Пока нет входящих лайков</p>
          ) : (
            incoming.map((p) => (
              <div key={p._id} className={styles.listCard}>
                <img
                  src={p.photoUrl || "/default-avatar.png"}
                  className={styles.listAvatar}
                />

                <div
                  className={styles.listInfo}
                  onClick={() => setViewProfile(p)}
                  style={{ cursor: "pointer" }}
                >
                  <h3>
                    {p.firstName},{" "}
                    {new Date().getFullYear() -
                      new Date(p.birthDate || "2000").getFullYear()}
                  </h3>
                  <p>
                    {p.university} • {p.course} курс
                  </p>

                  {/* ВЫВОДИМ СОПРОВОДИТЕЛЬНОЕ ПИСЬМО */}
                  {p.comment && (
                    <div className={styles.commentPreview}>«{p.comment}»</div>
                  )}
                </div>

                <div className={styles.listActions}>
                  <button
                    className={styles.rejectBtn}
                    onClick={() => handleAction(p.user, "reject")}
                  >
                    <X size={20} />
                  </button>
                  <button
                    className={styles.acceptBtn}
                    onClick={() => handleAction(p.user, "accept")}
                  >
                    <Check size={20} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "matches" && (
        <div className={styles.list}>
          {matches.length === 0 ? (
            <p className={styles.emptyText}>Пока нет взаимных лайков</p>
          ) : (
            matches.map((p) => (
              <div key={p._id} className={styles.listCard}>
                <img
                  src={p.photoUrl || "/default-avatar.png"}
                  className={styles.listAvatar}
                />

                {/* ДЕЛАЕМ КАРТОЧКУ КЛИКАБЕЛЬНОЙ ДЛЯ ПРОСМОТРА АНКЕТЫ */}
                <div
                  className={styles.listInfo}
                  onClick={() => setViewProfile(p)}
                  style={{ cursor: "pointer" }}
                >
                  <h3>
                    {p.firstName} {p.lastName}
                  </h3>
                  <p>{p.university}</p>
                </div>

                <button
                  className={styles.msgBtn}
                  onClick={() => handleMessage(p.user._id || p.user)}
                >
                  <MessageCircle size={20} /> Написать
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "matches" && (
        <div className={styles.list}>
          {matches.length === 0 ? (
            <p className={styles.emptyText}>Пока нет взаимных лайков</p>
          ) : (
            matches.map((p) => (
              <div key={p._id} className={styles.listCard}>
                <img
                  src={p.photoUrl || "/default-avatar.png"}
                  className={styles.listAvatar}
                />
                <div className={styles.listInfo}>
                  <h3>
                    {p.firstName} {p.lastName}
                  </h3>
                  <p>{p.university}</p>
                </div>
                <button
                  className={styles.msgBtn}
                  onClick={() => handleMessage(p.user._id || p.user)}
                >
                  <MessageCircle size={20} /> Написать
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "swiping" && (
        <RoommateSwiper myProfile={profile} onBack={() => setActiveTab("my")} />
      )}

      {isModalOpen && (
        <RoommateModal
          initialData={profile}
          onClose={() => setIsModalOpen(false)}
          onSaved={(newProfile) => {
            setProfile(newProfile);
            setIsModalOpen(false);
          }}
        />
      )}
      {viewProfile && (
        <RoommateViewModal
          profile={viewProfile}
          onClose={() => setViewProfile(null)}
        />
      )}
    </div>
  );
};

export default Roommate;
