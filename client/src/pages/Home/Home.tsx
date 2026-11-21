import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import {
  getPosts,
  getFollowingPosts,
  Post,
  PostCategory,
  PostFilters,
  CATEGORY_LABELS,
} from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import LoadingScreen from "../../components/LoadingScreen/LoadingScreen";
import styles from "./Home.module.css";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
type Filter = PostCategory | "all";
type Feed = "all" | "following" | "recommended";

const FILTERS: Filter[] = [
  "all",
  "job",
  "food",
  "fun",
  "teammate",
  "services",
  "general",
];
const SORTS: { value: NonNullable<PostFilters["sort"]>; label: string }[] = [
  { value: "new", label: "Сначала новые" },
  { value: "old", label: "Сначала старые" },
  { value: "price_asc", label: "Цена ↑" },
  { value: "price_desc", label: "Цена ↓" },
];

const Home: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const urlTag = searchParams.get("tag") || "";

  const [feed, setFeed] = useState<Feed>("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [showFilters, setShowFilters] = useState(false);

  // Основные фильтры (применяются по кнопке)
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [nearbyFilter, setNearbyFilter] = useState("");
  const [sort, setSort] = useState<NonNullable<PostFilters["sort"]>>("new");

  // Черновые фильтры (то, что ты вводишь в инпуты)
  const [tempMinPrice, setTempMinPrice] = useState("");
  const [tempMaxPrice, setTempMaxPrice] = useState("");
  const [tempNearby, setTempNearby] = useState("");
  const [tempSort, setTempSort] =
    useState<NonNullable<PostFilters["sort"]>>("new");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Синхронизация черновиков при открытии панели
  useEffect(() => {
    if (showFilters) {
      setTempMinPrice(minPrice);
      setTempMaxPrice(maxPrice);
      setTempNearby(nearbyFilter);
      setTempSort(sort);
    }
  }, [showFilters]);

  const applyFilters = () => {
    setMinPrice(tempMinPrice);
    setMaxPrice(tempMaxPrice);
    setNearbyFilter(tempNearby);
    setSort(tempSort);
    setShowFilters(false);
  };

  const query = useMemo<PostFilters>(
    () => ({
      category: filter,
      search,
      nearby: nearbyFilter,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
      tag: urlTag || undefined,
    }),
    [filter, search, nearbyFilter, minPrice, maxPrice, sort, urlTag],
  );

  useEffect(() => {
    setLoading(true);
    setPage(1);
    const fetcher = feed === "following" ? getFollowingPosts : getPosts;

    fetcher({ ...query, page: 1 })
      .then((data) => {
        setPosts(data.posts);
        setHasMore(data.hasMore);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [query, feed]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const fetcher = feed === "following" ? getFollowingPosts : getPosts;
      const data = await fetcher({ ...query, page: nextPage });
      setPosts((prev) => [...prev, ...data.posts]);
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  const resetFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    setSort("new");
    setSearchInput("");
    setNearbyFilter("");

    setTempMinPrice("");
    setTempMaxPrice("");
    setTempSort("new");
    setTempNearby("");
  };

  return (
    <div className={styles.page}>
      {user && (
        <div className={styles.topProfileBar}>
          <div className={styles.topProfileInfo}>
            <span className={styles.topProfileName}>{user.name}</span>
            <span className={styles.topProfileUsername}>@{user.username}</span>
          </div>
          <Link to="/profile" className={styles.topProfileAvatar}>
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} />
            ) : (
              user.name[0].toUpperCase()
            )}
          </Link>
        </div>
      )}

      <div className={styles.header}>
        <h1 className={styles.title}>Vuzly</h1>
        <p className={styles.subtitle}>Что тебя интересует сегодня?</p>
      </div>

      <div className={styles.feedTabs}>
        <button
          className={`${styles.feedTab} ${feed === "all" ? styles.feedTabActive : ""}`}
          onClick={() => setFeed("all")}
        >
          Все
        </button>
        <button
          className={`${styles.feedTab} ${feed === "following" ? styles.feedTabActive : ""}`}
          onClick={() => setFeed("following")}
        >
          Подписки
        </button>
      </div>

      <div className={styles.searchRow}>
        <div className={styles.searchBox}>
          <Search size={18} color="var(--text-tertiary)" />
          <input
            className={styles.searchInput}
            placeholder="Поиск по заголовку и описанию..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <button
          className={`${styles.iconBtn} ${showFilters ? styles.iconBtnActive : ""}`}
          onClick={() => setShowFilters((v) => !v)}
          aria-label="Фильтры"
        >
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {showFilters && (
        <div className={styles.filtersPanel}>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>Цена от</label>
            <input
              className={styles.filterInput}
              type="number"
              value={tempMinPrice}
              onChange={(e) => setTempMinPrice(e.target.value)}
              placeholder="0"
              onWheel={(e) => e.currentTarget.blur()}
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>до</label>
            <input
              className={styles.filterInput}
              type="number"
              value={tempMaxPrice}
              onChange={(e) => setTempMaxPrice(e.target.value)}
              placeholder="∞"
              onWheel={(e) => e.currentTarget.blur()}
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>Рядом с</label>
            <input
              className={styles.filterInput}
              value={tempNearby}
              onChange={(e) => setTempNearby(e.target.value)}
              placeholder="БГУИР, общежитие..."
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>Сортировка</label>
            <select
              className={styles.filterSelect}
              value={tempSort}
              onChange={(e) => setTempSort(e.target.value as any)}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.filterActions}>
            <button className={styles.resetBtn} onClick={resetFilters}>
              Сбросить
            </button>
            <button className={styles.applyBtn} onClick={applyFilters}>
              Сохранить
            </button>
          </div>
        </div>
      )}

      <div className={styles.categories}>
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`${styles.chip} ${filter === f ? styles.chipActive : ""}`}
            onClick={() => setFilter(f)}
          >
            {CATEGORY_LABELS[f]}
          </button>
        ))}
      </div>

      {loading && <LoadingScreen />}

      {!loading && posts.length === 0 && (
        <div className={styles.empty}>
          {feed === "following"
            ? "Здесь пока пусто. Подпишись на интересных людей — их посты появятся тут."
            : search
              ? `Ничего не найдено по запросу «${search}»`
              : "Пока нет записей в этой категории"}
        </div>
      )}

      {!loading &&
        posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            onUpdate={(updatedPost) => {
              setPosts((prevPosts) =>
                prevPosts.map((p) =>
                  p._id === updatedPost._id ? updatedPost : p,
                ),
              );
            }}
            onDelete={(id) =>
              setPosts((prev) => prev.filter((p) => p._id !== id))
            }
          />
        ))}

      {!loading && hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className={styles.loadMoreBtn}
        >
          {loadingMore ? "Загрузка..." : "Показать еще"}
        </button>
      )}
    </div>
  );
};

export default Home;
