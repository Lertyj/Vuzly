import React from "react";
import { X } from "lucide-react";
import styles from "./IosPushModal.module.css";

interface Props {
  onClose: () => void;
}

const IosPushModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>
          <X size={20} />
        </button>
        <h2 className={styles.title}>Уведомления на iPhone</h2>
        <div className={styles.content}>
          <p>
            Чтобы получать push-уведомления на iPhone, выполните следующие шаги:
          </p>
          <ol className={styles.list}>
            <li>
              Откройте наш сайт в браузере <b>Safari</b>.
            </li>
            <li>
              Нажмите кнопку <b>«Поделиться»</b> (квадрат со стрелкой вверх) в
              нижней панели.
            </li>
            <li>
              Прокрутите вниз и выберите <b>«На экран “Домой”»</b>.
            </li>
            <li>
              Нажмите <b>«Добавить»</b>.
            </li>
            <li>
              Откройте приложение с домашнего экрана и включите уведомления в
              настройках профиля.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default IosPushModal;
