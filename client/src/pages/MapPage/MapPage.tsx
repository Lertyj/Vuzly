import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { YMaps, Map, Placemark } from "@mr-igorinni/react-yandex-maps-fork";
import api from "../../api/axios";
import { Post } from "../../api/posts";
import { X, MapPin } from "lucide-react";
import styles from "./MapPage.module.css";

const MapPage = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [ymapsReady, setYmapsReady] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Post[] | null>(null);
  const navigate = useNavigate();

  // Ссылка на инстанс карты
  const mapRef = useRef<any>(null);

  useEffect(() => {
    const checkYmaps = setInterval(() => {
      if ((window as any).ymaps) {
        setYmapsReady(true);
        clearInterval(checkYmaps);
      }
    }, 100);
    return () => clearInterval(checkYmaps);
  }, []);

  useEffect(() => {
    api
      .get("/posts", { params: { hasLocation: true, limit: 100 } })
      .then(({ data }) => {
        const validPosts = data.posts.filter(
          (p: Post) => p.location && typeof p.location.lat === "number",
        );
        setPosts(validPosts);
      })
      .catch(console.error);
  }, []);

  // ФИКС КАРТЫ: когда модалка закрывается, "будим" карту
  useEffect(() => {
    if (!selectedGroup && mapRef.current) {
      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.container.fitToViewport();
        }
      }, 100);
    }
  }, [selectedGroup]);

  const groupedPosts = useMemo(() => {
    const groups: Record<string, Post[]> = {};
    posts.forEach((post) => {
      if (post.location) {
        const key = `${post.location.lat},${post.location.lng}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(post);
      }
    });
    return Object.values(groups);
  }, [posts]);

  return (
    <div className={styles.page}>
      <YMaps query={{ apikey: import.meta.env.VITE_YANDEX_MAPS_API_KEY }}>
        <Map
          instanceRef={(map) => (mapRef.current = map)} // <-- Ссылка на карту
          defaultState={{ center: [53.9006, 27.559], zoom: 11 }}
          width="100%"
          height="100%"
        >
          {groupedPosts.map((group) => {
            const firstPost = group[0];
            const location = firstPost.location!;

            return (
              <Placemark
                key={`${location.lat},${location.lng}`}
                geometry={[location.lat, location.lng]}
                properties={{
                  hintContent: `Постов здесь: ${group.length}`,
                }}
                options={{
                  hasBalloon: false,
                  hasHint: true,
                  iconColor: "#32ba90",
                }}
                modules={["geoObject.addon.hint"]}
                onClick={() => setSelectedGroup(group)}
              />
            );
          })}
        </Map>
      </YMaps>

      {/* МОДАЛКА */}
      {selectedGroup && (
        <div
          className={styles.modalOverlay}
          onClick={() => setSelectedGroup(null)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleWrap}>
                <MapPin size={20} className={styles.modalIcon} />
                <h2 className={styles.modalTitle}>
                  {selectedGroup.length > 1
                    ? `Постов по адресу: ${selectedGroup.length}`
                    : "Пост на карте"}
                </h2>
              </div>
              <button
                className={styles.closeBtn}
                onClick={() => setSelectedGroup(null)}
              >
                <X size={24} />
              </button>
            </div>

            <div className={styles.modalBody}>
              {selectedGroup.map((post) => {
                const imageUrl = post.imageUrls?.[0] || post.imageUrl || "";
                return (
                  <div key={post._id} className={styles.postCard}>
                    {imageUrl && (
                      <div className={styles.postImageWrap}>
                        <img
                          src={imageUrl}
                          alt={post.title}
                          className={styles.postImage}
                        />
                      </div>
                    )}
                    <div className={styles.postInfo}>
                      <h3 className={styles.postTitle}>{post.title}</h3>
                      <p className={styles.postDesc}>{post.description}</p>
                      {post.price ? (
                        <div className={styles.postPrice}>{post.price} Br</div>
                      ) : null}
                      <button
                        className={styles.goToPostBtn}
                        onClick={() => navigate(`/post/${post._id}`)}
                      >
                        Перейти к посту
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapPage;
