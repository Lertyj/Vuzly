import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import {
  calculateCompatibility,
  getCompatibilityDetails,
} from "../../utils/compatibility";
import { X, Heart, MessageSquare, RotateCcw, ChevronLeft } from "lucide-react";
import CompatibilityModal from "../CompatibilityModal/CompatibilityModal";
import styles from "./RoommateSwiper.module.css";

interface Props {
  myProfile: any;
  onBack: () => void;
}

const RoommateSwiper: React.FC<Props> = ({ myProfile, onBack }) => {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCommenting, setIsCommenting] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);

  const fetchProfiles = () => {
    api.get("/roommate/match").then((res) => {
      setProfiles(res.data);
      setCurrentIndex(0);
    });
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const current = profiles[currentIndex];

  const handleSwipe = async (type: "like" | "dislike", comment?: string) => {
    if (type === "like" && current) {
      await api.post("/roommate/like", {
        targetUserId: current.user._id,
        comment,
      });
    }

    const card = document.getElementById("swipe-card");
    if (card) {
      card.classList.add(
        type === "like" ? styles.swipeRight : styles.swipeLeft,
      );
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
        setIsCommenting(false);
        setCommentText("");
        card.classList.remove(styles.swipeRight, styles.swipeLeft);
      }, 300);
    }
  };

  if (!current) {
    return (
      <div className={styles.container}>
        <button className={styles.backBtn} onClick={onBack}>
          <ChevronLeft size={24} />
        </button>
        <div style={{ textAlign: "center", marginTop: 100 }}>
          <h2>Анкеты закончились!</h2>
          <button className={styles.refreshBtn} onClick={fetchProfiles}>
            <RotateCcw size={20} /> Обновить
          </button>
        </div>
      </div>
    );
  }

  const compatibility = calculateCompatibility(myProfile, current);
  const matchDetails = getCompatibilityDetails(myProfile, current);

  // --- ЧЕЛОВЕЧЕСКИЕ НАЗВАНИЯ ДЛЯ ПОЛА И СМЕНЫ ---
  const genderText =
    current.gender === "male"
      ? "Парень"
      : current.gender === "female"
        ? "Девушка"
        : "";
  const shiftText =
    current.studyShift === "first"
      ? "1 смена"
      : current.studyShift === "second"
        ? "2 смена"
        : "";

  const age =
    new Date().getFullYear() -
    new Date(current.birthDate || "2000").getFullYear();

  return (
    <div className={styles.container}>
      <button
        className={styles.backBtn}
        onClick={onBack}
        title="Назад к анкете"
      >
        <ChevronLeft size={28} />
      </button>

      <div id="swipe-card" className={styles.card}>
        <div className={styles.imageContainer}>
          <img src={current.photoUrl || "/default-avatar.png"} alt="Roommate" />

          <div
            className={styles.matchBadge}
            onClick={() => setIsMatchModalOpen(true)}
            title="Нажми, чтобы узнать детали"
          >
            {compatibility}% совпадение
          </div>
        </div>

        <div className={styles.info}>
          <h2>
            {current.firstName}, {age} лет{" "}
            {genderText && (
              <span style={{ fontWeight: 400, color: "var(--text-secondary)" }}>
                • {genderText}
              </span>
            )}
          </h2>

          <p>
            {current.university} • {current.course} курс
            {shiftText && ` • ${shiftText}`}
          </p>

          <p className={styles.bio}>{current.bio}</p>
          {current.maxBudget && <p>Бюджет: до {current.maxBudget} BYN</p>}
        </div>
      </div>

      <div className={styles.actions}>
        <button
          className={styles.dislikeBtn}
          onClick={() => handleSwipe("dislike")}
        >
          <X size={32} />
        </button>
        <button
          className={styles.commentBtn}
          onClick={() => setIsCommenting(true)}
        >
          <MessageSquare size={28} />
        </button>
        <button className={styles.likeBtn} onClick={() => handleSwipe("like")}>
          <Heart size={32} />
        </button>
      </div>

      {isCommenting && (
        <div className={styles.commentOverlay}>
          <div className={styles.commentModal}>
            <h3>Написать сообщение</h3>
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Привет! Мне кажется, мы отлично поладим..."
            />
            <div className={styles.commentActions}>
              <button onClick={() => setIsCommenting(false)}>Отмена</button>
              <button onClick={() => handleSwipe("like", commentText)}>
                Отправить
              </button>
            </div>
          </div>
        </div>
      )}

      {isMatchModalOpen && (
        <CompatibilityModal
          matches={matchDetails}
          compatibility={compatibility}
          onClose={() => setIsMatchModalOpen(false)}
        />
      )}
    </div>
  );
};

export default RoommateSwiper;
