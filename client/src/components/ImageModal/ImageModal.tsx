import React, { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./ImageModal.module.css";

interface Props {
  images: string[];
  initialIndex: number;
  onClose: () => void;
}

const ImageModal: React.FC<Props> = ({ images, initialIndex, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // Стейты для свайпа
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Минимальная дистанция свайпа (в пикселях)
  const minSwipeDistance = 50;

  const handleNext = () => {
    if (currentIndex < images.length - 1) setCurrentIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) handleNext();
    if (isRightSwipe) handlePrev();
  };

  // Закрытие по Esc и переключение по стрелкам на клавиатуре
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, onClose]);

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button className={styles.closeBtn} onClick={onClose}>
        <X size={28} />
      </button>

      {images.length > 1 && (
        <div className={styles.counter}>
          {currentIndex + 1} / {images.length}
        </div>
      )}

      <div
        className={styles.imageContainer}
        onClick={(e) => e.stopPropagation()} // Клик по картинке не закрывает модалку
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Левая стрелка (для ПК) */}
        {currentIndex > 0 && (
          <button
            className={`${styles.navBtn} ${styles.prevBtn}`}
            onClick={handlePrev}
          >
            <ChevronLeft size={36} />
          </button>
        )}

        <div
          className={styles.track}
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {images.map((url, i) => (
            <div key={i} className={styles.slide}>
              <img
                src={url}
                className={styles.fullImage}
                alt={`Фото ${i + 1}`}
                draggable={false}
              />
            </div>
          ))}
        </div>

        {/* Правая стрелка (для ПК) */}
        {currentIndex < images.length - 1 && (
          <button
            className={`${styles.navBtn} ${styles.nextBtn}`}
            onClick={handleNext}
          >
            <ChevronRight size={36} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ImageModal;
