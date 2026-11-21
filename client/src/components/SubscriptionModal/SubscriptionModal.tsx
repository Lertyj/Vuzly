import React from "react";
import { X, Crown } from "lucide-react";
import styles from "./SubscriptionModal.module.css";

interface Props {
  onClose: () => void;
}

const SubscriptionModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>
          <X size={20} />
        </button>

        <div className={styles.iconWrap}>
          <Crown size={32} color="var(--tertiary)" />
        </div>

        <h2 className={styles.title}>Подписка Plus</h2>
        <p className={styles.text}>
          Хочешь получить возможность ставить обои в чат?
        </p>
        <p className={styles.price}>
          Оформи подписку всего за <strong>10 BYN</strong> в месяц!
        </p>
        <p className={styles.contact}>
          Для покупки напиши в Telegram:{" "}
          <a
            href="https://t.me/lertyjj"
            target="_blank"
            rel="noopener noreferrer"
          >
            @lertyjj
          </a>
        </p>

        <a
          href="https://t.me/lertyjj"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.tgBtn}
        >
          Написать в Telegram
        </a>
      </div>
    </div>
  );
};

export default SubscriptionModal;
