import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { PublicUser } from "../../api/users";
import styles from "./UsersListModal.module.css";

interface Props {
  title: string;
  users: PublicUser[];
  onClose: () => void;
}

const UsersListModal: React.FC<Props> = ({ title, users, onClose }) => {
  const initials = (name?: string) => (name ? name[0].toUpperCase() : "?");

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className={styles.list}>
          {users.length === 0 && <p className={styles.empty}>Список пуст</p>}
          {users.map((u) => (
            <Link
              to={`/profile/${u._id}`}
              key={u._id}
              className={styles.item}
              onClick={onClose}
            >
              <div className={styles.avatar}>
                {u.avatarUrl ? (
                  <img
                    src={u.avatarUrl}
                    alt={u.name}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials(u.name)
                )}
              </div>
              <div className={styles.info}>
                <div className={styles.name}>{u.name}</div>
                <div className={styles.username}>@{u.username || "user"}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UsersListModal;
