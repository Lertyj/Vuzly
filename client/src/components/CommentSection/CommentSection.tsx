import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Send,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Edit2,
  Trash2,
} from "lucide-react";
import {
  getComments,
  createComment,
  deleteComment,
  editComment,
  toggleCommentLike,
  Comment,
} from "../../api/comments";
import { useAuth } from "../../context/AuthContext";
import { formatTimeAgo } from "../../utils/timeAgo";
import VerifiedBadge from "../VerifiedBadge/VerifiedBadge";

import styles from "./CommentSection.module.css";

interface Props {
  postId: string;
  onCountChange?: (count: number) => void;
}

const CommentSection: React.FC<Props> = ({ postId, onCountChange }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Состояния для меню и редактирования
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    getComments(postId)
      .then((data) => {
        setComments(data);
        onCountChange?.(data.length);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [postId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      const c = await createComment(postId, trimmed);
      setComments((prev) => [...prev, c]);
      setText("");
      onCountChange?.(comments.length + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = (username?: string, userId?: string) => {
    const tag = username || `user_${userId?.slice(-4)}`;
    setText(`@${tag} `);
    inputRef.current?.focus();
  };

  // Чистый лайк без алертов
  const handleLike = async (commentId: string) => {
    if (!user) return;

    // Оптимистичное обновление
    setComments((prev) =>
      prev.map((c) =>
        c._id === commentId
          ? {
              ...c,
              isLiked: !c.isLiked,
              likesCount: c.isLiked ? c.likesCount - 1 : c.likesCount + 1,
            }
          : c,
      ),
    );

    try {
      const data = await toggleCommentLike(commentId);
      setComments((prev) =>
        prev.map((c) =>
          c._id === commentId
            ? { ...c, likesCount: data.likesCount, isLiked: data.isLiked }
            : c,
        ),
      );
    } catch (err) {
      console.error("Ошибка лайка:", err);
      // Откатываем, если сервер упал
      setComments((prev) =>
        prev.map((c) =>
          c._id === commentId
            ? {
                ...c,
                isLiked: !c.isLiked,
                likesCount: c.isLiked ? c.likesCount - 1 : c.likesCount + 1,
              }
            : c,
        ),
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteComment(id);
      const next = comments.filter((c) => c._id !== id);
      setComments(next);
      onCountChange?.(next.length);
      setActiveMenuId(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Начинаем редактирование
  const startEdit = (id: string, currentText: string) => {
    setEditingId(id);
    setEditText(currentText);
    setActiveMenuId(null);
  };

  // Сохраняем редактирование
  const handleSaveEdit = async (id: string) => {
    if (!editText.trim()) return;
    try {
      const updated = await editComment(id, editText.trim());
      setComments((prev) =>
        prev.map((c) => (c._id === id ? { ...c, text: updated.text } : c)),
      );
      setEditingId(null);
    } catch (err) {
      console.error("Ошибка редактирования:", err);
    }
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Пост</h3>

      {loading && <div className={styles.empty}>Загрузка...</div>}

      {!loading && comments.length === 0 && (
        <div className={styles.empty}>
          Комментариев пока нет. Начните обсуждение!
        </div>
      )}

      <div className={styles.list}>
        {comments.map((c) => (
          <div key={c._id} className={styles.item}>
            <div className={styles.avatarCol}>
              <Link to={`/profile/${c.author._id}`} className={styles.avatar}>
                {c.author.avatarUrl ? (
                  <img
                    src={c.author.avatarUrl}
                    alt={c.author.name}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials(c.author.name)
                )}
              </Link>
              <div className={styles.threadLine}></div>
            </div>

            <div className={styles.contentCol}>
              <div className={styles.head}>
                <Link
                  to={`/profile/${c.author._id}`}
                  className={styles.username}
                >
                  {c.author.username || c.author.name}
                  {c.author.isVerifiedBadge && <VerifiedBadge size={14} />}
                </Link>
                <span className={styles.time}>
                  {formatTimeAgo(c.createdAt)}
                </span>

                {(c.isMine || user?.role === "admin") && !editingId && (
                  <div
                    className={styles.menuWrap}
                    ref={activeMenuId === c._id ? menuRef : null}
                  >
                    <button
                      className={styles.moreBtn}
                      onClick={() =>
                        setActiveMenuId(activeMenuId === c._id ? null : c._id)
                      }
                    >
                      <MoreHorizontal size={18} />
                    </button>

                    {activeMenuId === c._id && (
                      <div className={styles.dropdownMenu}>
                        <button
                          className={styles.menuItem}
                          onClick={() => startEdit(c._id, c.text)}
                        >
                          <Edit2 size={14} /> Изменить
                        </button>
                        <button
                          className={`${styles.menuItem} ${styles.menuItemDanger}`}
                          onClick={() => handleDelete(c._id)}
                        >
                          <Trash2 size={14} /> Удалить
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Если редактируем — показываем инпут, иначе текст */}
              {editingId === c._id ? (
                <div className={styles.editBox}>
                  <textarea
                    className={styles.editInput}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    autoFocus
                  />
                  <div className={styles.editActions}>
                    <button
                      className={styles.cancelBtn}
                      onClick={() => setEditingId(null)}
                    >
                      Отмена
                    </button>
                    <button
                      className={styles.saveBtn}
                      onClick={() => handleSaveEdit(c._id)}
                    >
                      Сохранить
                    </button>
                  </div>
                </div>
              ) : (
                <p className={styles.text}>{c.text}</p>
              )}

              <div className={styles.actions}>
                <button
                  className={`${styles.actionBtn} ${c.isLiked ? styles.likeActive : ""}`}
                  onClick={() => handleLike(c._id)}
                  disabled={!user}
                >
                  <Heart size={18} fill={c.isLiked ? "currentColor" : "none"} />
                  {c.likesCount > 0 && <span>{c.likesCount}</span>}
                </button>

                <button
                  className={styles.actionBtn}
                  onClick={() => handleReply(c.author.username, c.author._id)}
                >
                  <MessageCircle size={18} />
                  <span>Ответить</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.formWrapper}>
        {user ? (
          <form className={styles.form} onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              className={styles.input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Добавьте ответ..."
              rows={1}
              maxLength={1000}
            />
            <button
              className={styles.submit}
              type="submit"
              disabled={!text.trim() || submitting}
            >
              {submitting ? "..." : <Send size={20} />}
            </button>
          </form>
        ) : (
          <div className={styles.login}>
            <Link to="/login">Войдите</Link>, чтобы оставить комментарий
          </div>
        )}
      </div>
    </div>
  );
};

export default CommentSection;
