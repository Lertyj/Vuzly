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
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  const fetchComments = () => {
    setLoading(true);
    getComments(postId)
      .then((data) => {
        setComments(data);
        onCountChange?.(data.length);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComments();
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
      await createComment(postId, trimmed, replyTo?._id);
      setText("");
      setReplyTo(null);
      fetchComments(); // Перезапрашиваем данные с сервера
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplyClick = (comment: Comment) => {
    const tag =
      comment.author.username || `user_${comment.author._id.slice(-4)}`;
    setReplyTo(comment);
    setText(`@${tag} `);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleLike = async (commentId: string) => {
    if (!user) return;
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
    if (!window.confirm("Удалить комментарий?")) return;
    try {
      await deleteComment(id);
      fetchComments();
      setActiveMenuId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const startEdit = (id: string, currentText: string) => {
    setEditingId(id);
    setEditText(currentText);
    setActiveMenuId(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editText.trim()) return;
    try {
      await editComment(id, editText.trim());
      fetchComments();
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

  // СБОРКА ДЕРЕВА КАЖДЫЙ РЕНДЕР
  const roots: (Comment & { replies: Comment[] })[] = [];
  const repliesMap: Record<string, Comment[]> = {};

  comments.forEach((c) => {
    if (c.parentId) {
      if (!repliesMap[c.parentId]) repliesMap[c.parentId] = [];
      repliesMap[c.parentId].push(c);
    }
  });

  comments.forEach((c) => {
    if (!c.parentId) {
      roots.push({ ...c, replies: repliesMap[c._id] || [] });
    }
  });

  roots.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  roots.forEach((r) =>
    r.replies.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    ),
  );

  const renderCommentBody = (
    comment: Comment,
    isLast: boolean,
    isReply = false,
  ) => (
    <div className={styles.item}>
      {/* Колонка с аватаркой и линией */}
      <div className={styles.avatarCol}>
        <Link to={`/profile/${comment.author._id}`} className={styles.avatar}>
          {comment.author.avatarUrl ? (
            <img src={comment.author.avatarUrl} alt="" />
          ) : (
            initials(comment.author.name)
          )}
        </Link>

        {/* Линия, которая тянется вниз */}
        {!isLast && <div className={styles.threadLine}></div>}
      </div>

      <div className={styles.contentCol}>
        <div className={styles.head}>
          <Link
            to={`/profile/${comment.author._id}`}
            className={styles.username}
          >
            {comment.author.username || comment.author.name}
          </Link>
          <span className={styles.time}>
            {formatTimeAgo(comment.createdAt)}
          </span>

          {comment.isMine && !editingId && (
            <div
              className={styles.menuWrap}
              ref={activeMenuId === comment._id ? menuRef : null}
            >
              <button
                className={styles.moreBtn}
                onClick={() =>
                  setActiveMenuId(
                    activeMenuId === comment._id ? null : comment._id,
                  )
                }
              >
                <MoreHorizontal size={18} />
              </button>
              {activeMenuId === comment._id && (
                <div className={styles.dropdownMenu}>
                  <button
                    className={styles.menuItem}
                    onClick={() => startEdit(comment._id, comment.text)}
                  >
                    <Edit2 size={14} /> Изменить
                  </button>
                  <button
                    className={`${styles.menuItem} ${styles.menuItemDanger}`}
                    onClick={() => handleDelete(comment._id)}
                  >
                    <Trash2 size={14} /> Удалить
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {editingId === comment._id ? (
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
                onClick={() => handleSaveEdit(comment._id)}
              >
                Сохранить
              </button>
            </div>
          </div>
        ) : (
          <p className={styles.text}>{comment.text}</p>
        )}

        <div className={styles.actions}>
          <button
            className={`${styles.actionBtn} ${comment.isLiked ? styles.likeActive : ""}`}
            onClick={() => handleLike(comment._id)}
            disabled={!user}
          >
            <Heart size={18} fill={comment.isLiked ? "currentColor" : "none"} />
            {comment.likesCount > 0 && <span>{comment.likesCount}</span>}
          </button>

          <button
            className={styles.actionBtn}
            onClick={() => handleReplyClick(comment)}
          >
            <MessageCircle size={18} />
            <span>Ответить</span>
          </button>
        </div>
      </div>
    </div>
  );
  return (
    <div className={styles.wrapper}>
      <h3 className={styles.title}>Ветка</h3>

      {loading && <div className={styles.empty}>Загрузка...</div>}
      {!loading && comments.length === 0 && (
        <div className={styles.empty}>
          Комментариев пока нет. Начните обсуждение!
        </div>
      )}

      <div className={styles.list}>
        {roots.map((thread) => (
          <div key={thread._id} className={styles.threadWrapper}>
            {/* Корневой комментарий: линия тянется вниз, если есть ответы */}
            {renderCommentBody(thread, thread.replies.length === 0)}

            {thread.replies.length > 0 && (
              <div className={styles.repliesContainer}>
                {thread.replies.map((reply, index) => (
                  <div key={reply._id} className={styles.replyItem}>
                    {renderCommentBody(
                      reply,
                      index === thread.replies.length - 1,
                      true,
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className={styles.formWrapper}>
        {user ? (
          <form className={styles.form} onSubmit={handleSubmit}>
            {replyTo && (
              <div className={styles.replyPreview}>
                <div className={styles.replyPreviewContent}>
                  <div className={styles.replyPreviewName}>
                    Ответ на @{replyTo.author.username || replyTo.author.name}
                  </div>
                  <div className={styles.replyPreviewText}>{replyTo.text}</div>
                </div>
                <button
                  className={styles.closeReplyBtn}
                  type="button"
                  onClick={() => setReplyTo(null)}
                >
                  ✕
                </button>
              </div>
            )}

            <div className={styles.formRow}>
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
            </div>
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
