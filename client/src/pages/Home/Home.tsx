import React, { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import {
  getPosts,
  getFollowingPosts,
  Post,
  PostCategory,
  PostFilters,
  CATEGORY_LABELS,
  getRecommendedPosts,
} from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import styles from "./Home.module.css";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
type Filter = PostCategory | "all";
type Feed = "all" | "following" | "recommended";

const FILTERS: Filter[] = ["all", "job", "food", "fun", "teammate"];
const SORTS: { value: NonNullable<PostFilters["sort"]>; label: string }[] = [
  { value: "new", label: "Сначала новые" },
  { value: "old", label: "Сначала старые" },
  { value: "price_asc", label: "Цена ↑" },
  { value: "price_desc", label: "Цена ↓" },
];

const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTag = searchParams.get("tag") || "";
  const [feed, setFeed] = useState<Feed>("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nearbyFilter, setNearbyFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<NonNullable<PostFilters["sort"]>>("new");
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useMemo<PostFilters>(
    () => ({
      category: filter,
      search,
      nearby: nearbyFilter, // <-- ДОБАВИЛИ
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
      tag: urlTag || undefined, // <-- Добавили тег
    }),
    [filter, search, minPrice, maxPrice, sort, urlTag],
  );
  // В useEffect, где загружаются посты (при смене фильтров):
  useEffect(() => {
    setLoading(true);
    setPage(1);
    const fetcher =
      feed === "following"
        ? getFollowingPosts
        : feed === "recommended"
          ? getRecommendedPosts
          : getPosts;
    fetcher({ ...query, page: 1 })
      .then((data) => {
        setPosts(data.posts);
        setHasMore(data.hasMore);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [query, feed]);

  // Функция подгрузки следующей страницы:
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
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vuzly</h1>
        <p className={styles.subtitle}>Что тебя интересует сегодня?</p>
      </div>

      {/* Переключатель лент */}
      <div className={styles.feedTabs}>
        <button
          className={`${styles.feedTab} ${feed === "all" ? styles.feedTabActive : ""}`}
          onClick={() => setFeed("all")}
        >
          Все
        </button>
        <button
          className={`${styles.feedTab} ${
            feed === "following" ? styles.feedTabActive : ""
          }`}
          onClick={() => setFeed("following")}
        >
          Подписки
        </button>
      </div>
      <button
        className={`${styles.feedTab} ${feed === "recommended" ? styles.feedTabActive : ""}`}
        onClick={() => setFeed("recommended")}
      >
        Для вас
      </button>
      {/* Поиск */}
      <div className={styles.searchRow}>
        <div className={styles.searchBox}>
          <Search size={18} color="#999" />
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
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="0"
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>до</label>
            <input
              className={styles.filterInput}
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="∞"
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>Рядом с</label>
            <input
              className={styles.filterInput}
              value={nearbyFilter}
              onChange={(e) => setNearbyFilter(e.target.value)}
              placeholder="БГУИР, общежитие..."
            />
          </div>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel}>Сортировка</label>
            <select
              className={styles.filterSelect}
              value={sort}
              onChange={(e) => setSort(e.target.value as any)}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <button className={styles.resetBtn} onClick={resetFilters}>
            Сбросить
          </button>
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

      {loading && (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      )}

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
            onDelete={(id) =>
              setPosts((prev) => prev.filter((p) => p._id !== id))
            }
            // ВОТ ЭТА СТРОКА ОБНОВЛЯЕТ ПОСТ В ЛЕНТЕ:
            onUpdate={(updated) =>
              setPosts((prev) =>
                prev.map((p) => (p._id === updated._id ? updated : p)),
              )
            }
          />
        ))}
      {!loading && hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: "20px",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-dark)",
            borderRadius: "12px",
            cursor: "pointer",
            fontWeight: 600,
            color: "var(--text-primary)", // <--- ВОТ ЭТА СТРОКА ВСЁ ЧИНИТ
          }}
        >
          {loadingMore ? "Загрузка..." : "Показать еще"}
        </button>
      )}
    </div>
  );
};

export default Home;
