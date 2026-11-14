import React from "react";
import { X, CheckCircle2 } from "lucide-react";
import styles from "./CompatibilityModal.module.css";

interface Props {
  matches: { label: string; value: string }[];
  compatibility: number;
  onClose: () => void;
}

const CompatibilityModal: React.FC<Props> = ({
  matches,
  compatibility,
  onClose,
}) => {
  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Ваши совпадения</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.scoreBox}>
            <span className={styles.score}>{compatibility}%</span>
            <span className={styles.scoreText}>совпадение</span>
          </div>

          {matches.length === 0 ? (
            <p className={styles.empty}>
              Вы еще не заполнили анкету до конца, поэтому мы не можем показать
              детали совпадений.
            </p>
          ) : (
            <div className={styles.list}>
              {matches.map((m, i) => (
                <div key={i} className={styles.item}>
                  <CheckCircle2 size={20} className={styles.icon} />
                  <span className={styles.itemText}>{m.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompatibilityModal;
