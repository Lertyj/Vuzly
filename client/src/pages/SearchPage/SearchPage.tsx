import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { searchUsers, PublicUser } from "../../api/users";
import styles from "./SearchPage.module.css";

const SearchPage: React.FC = () => {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setUsers([]);
      return;
    }
    setLoading(true);
    searchUsers(debounced)
      .then(setUsers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [debounced]);

  const initials = (name: string) =>
    name
      .split(" ")
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Поиск людей</h1>

      <div className={styles.searchBox}>
        <Search size={18} color="#999" />
        <input
          className={styles.input}
          placeholder="Введите имя или email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {loading && <div className={styles.hint}>Поиск...</div>}

      {!loading && debounced.trim().length < 2 && (
        <div className={styles.hint}>
          Введите минимум 2 символа, чтобы начать поиск
        </div>
      )}

      {!loading && debounced.trim().length >= 2 && users.length === 0 && (
        <div className={styles.empty}>Ничего не найдено</div>
      )}

      {!loading && users.length > 0 && (
        <div className={styles.list}>
          {users.map((u) => (
            <Link key={u._id} to={`/profile/${u._id}`} className={styles.item}>
              <div className={styles.avatar}>
                {u.avatarUrl ? (
                  <img src={u.avatarUrl} alt={u.name} />
                ) : (
                  initials(u.name)
                )}
              </div>
              <div className={styles.info}>
                <p className={styles.name}>{u.name}</p>
                <p className={styles.email}>{u.email}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchPage;
