import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { YMaps, Map, Placemark } from "@mr-igorinni/react-yandex-maps-fork";
import api from "../../api/axios";
import { Post } from "../../api/posts";
import { X, MapPin } from "lucide-react";
import styles from "./MapPage.module.css";

// Функция для создания SVG-маркера (как капля, но с иконкой внутри)
const createCustomMarker = (color: string) => {
  // Используем SVG-строку. Цвет передается динамически.
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 40 48">
      <path d="M20 0C8.954 0 0 8.954 0 20c0 11.046 20 28 20 28s20-16.954 20-28C40 8.954 31.046 0 20 0z" fill="${color}"/>
      <circle cx="20" cy="18" r="8" fill="#ffffff" />
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const MapPage = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Post[] | null>(null);
  const navigate = useNavigate();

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

  // Группируем посты по координатам
  const groupedPosts: Record<string, Post[]> = {};
  posts.forEach((post) => {
    if (post.location) {
      const key = `${post.location.lat},${post.location.lng}`;
      if (!groupedPosts[key]) groupedPosts[key] = [];
      groupedPosts[key].push(post);
    }
  });

  // Определяем цвет в зависимости от категории
  const getMarkerColor = (category: string) => {
    switch (category) {
      case "job":
        return "#9333ea"; // Фиолетовый
      case "food":
        return "#ff6000"; // Оранжевый
      case "fun":
        return "#32ba90"; // Зеленый
      case "services":
        return "#3b82f6"; // Синий
      default:
        return "#52525b"; // Серый
    }
  };

  return (
    <div className={styles.page}>
      <YMaps query={{ apikey: import.meta.env.VITE_YANDEX_MAPS_API_KEY }}>
        <Map
          defaultState={{ center: [53.9006, 27.559], zoom: 11 }}
          width="100%"
          height="100%"
        >
          {Object.entries(groupedPosts).map(([key, group]) => {
            const location = group[0].location!;
            const mainCategory = group[0].category;
            const markerColor = getMarkerColor(mainCategory);

            return (
              <Placemark
                key={key}
                geometry={[location.lat, location.lng]}
                properties={{
                  hintContent: `Постов здесь: ${group.length}`,
                }}
                options={{
                  hasBalloon: false,
                  iconLayout: "default#image", // Используем кастомную картинку
                  iconImageHref: createCustomMarker(markerColor), // Наш SVG
                  iconImageSize: [32, 38], // Размер картинки
                  iconImageOffset: [-16, -38], // Смещение, чтобы острие капли указывало на точку
                }}
                onClick={() => setSelectedGroup(group)}
              />
            );
          })}
        </Map>
      </YMaps>

      {/* МОДАЛКА С ПОСТАМИ (осталась без изменений) */}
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
