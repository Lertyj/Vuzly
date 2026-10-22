import React, { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Link } from "react-router-dom";
import {
  getComments,
  createComment,
  deleteComment,
  Comment,
} from "../../api/comments";
import { useAuth } from "../../context/AuthContext";
import styles from "./CommentSection.module.css";

interface Props {
  postId: string;
  onCountChange?: (count: number) => void;
}

const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "только что";
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ч`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} д`;
  return new Date(iso).toLocaleDateString("ru-RU");
};

const CommentSection: React.FC<Props> = ({ postId, onCountChange }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const handleDelete = async (id: string) => {
    try {
      await deleteComment(id);
      const next = comments.filter((c) => c._id !== id);
      setComments(next);
      onCountChange?.(next.length);
    } catch (err) {
      console.error(err);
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
      <h3 className={styles.title}>
        Комментарии {comments.length > 0 && `(${comments.length})`}
      </h3>

      {loading && <div className={styles.empty}>Загрузка...</div>}

      {!loading && comments.length === 0 && (
        <div className={styles.empty}>Комментариев пока нет</div>
      )}

      {comments.length > 0 && (
        <div className={styles.list}>
          {comments.map((c) => (
            <div key={c._id} className={styles.item}>
              <Link to={`/profile/${c.author._id}`} className={styles.avatar}>
                {c.author.avatarUrl ? (
                  <img src={c.author.avatarUrl} alt={c.author.name} />
                ) : (
                  initials(c.author.name)
                )}
              </Link>
              <div className={styles.body}>
                <div className={styles.head}>
                  <Link to={`/profile/${c.author._id}`} className={styles.name}>
                    {c.author.name}
                  </Link>
                  <span className={styles.time}>{timeAgo(c.createdAt)}</span>
                  {c.isMine && (
                    <button
                      className={styles.deleteBtn}
                      onClick={() => handleDelete(c._id)}
                    >
                      Удалить
                    </button>
                  )}
                </div>
                <p className={styles.text}>{c.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {user ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <textarea
            className={styles.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Написать комментарий..."
            rows={1}
            maxLength={1000}
          />
          <button
            className={styles.submit}
            type="submit"
            disabled={!text.trim() || submitting}
            aria-label="Отправить"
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
  );
};

export default CommentSection;
