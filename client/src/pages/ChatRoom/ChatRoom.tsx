import React, { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  getMessages,
  sendMessage,
  ChatMessage,
  getConversationById,
  ChatUser,
  markChatAsRead,
  editMessage,
  deleteMessage,
  deleteConversation,
  updateWallpaper,
} from "../../api/chat";
import { uploadImage } from "../../api/uploads";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useNotifications } from "../../context/NotificationsContext";
import {
  ArrowLeft,
  Send,
  Paperclip,
  Edit2,
  Trash2,
  X,
  Reply,
} from "lucide-react";
import VerifiedBadge from "../../components/VerifiedBadge/VerifiedBadge";
import MultiImageUploader from "../../components/MultiImageUploader/MultiImageUploader";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import styles from "./ChatRoom.module.css";
import SubscriptionModal from "../../components/SubscriptionModal/SubscriptionModal";

const ChatRoom = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const { refreshChatCount } = useNotifications();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversation, setConversation] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<ChatUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState<{
    type: "message" | "chat";
    id?: string;
  } | null>(null);
  const [text, setText] = useState("");

  // Модалка отправки фото
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [pendingText, setPendingText] = useState("");

  // Контекстное меню сообщений
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(
    null,
  );
  const [editText, setEditText] = useState("");

  // Ответ на сообщение
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);

  // Инфо о пользователе и обои
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    markChatAsRead(id).then(refreshChatCount).catch(console.error);

    getMessages(id).then((data) => {
      setMessages(data);
      setLoading(false);
    });

    getConversationById(id)
      .then((conv) => {
        setConversation(conv);
        const other = conv.participants.find((p) => p._id !== user?._id);
        if (other) setOtherUser(other);
      })
      .catch(console.error);

    if (socket) {
      socket.on("new_message", (newMsg: ChatMessage) => {
        if (newMsg.conversation === id) {
          setMessages((prev) => [...prev, newMsg]);
          markChatAsRead(id).then(refreshChatCount);
        }
      });
      socket.on("update_message", (updatedMsg: ChatMessage) => {
        if (updatedMsg.conversation === id) {
          setMessages((prev) =>
            prev.map((m) => (m._id === updatedMsg._id ? updatedMsg : m)),
          );
        }
      });
      return () => {
        socket.off("new_message");
        socket.off("update_message");
      };
    }
  }, [id, socket, user?._id, refreshChatCount]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Закрытие меню при клике вне его
  useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !id) return;
    const msgText = text;
    setText("");
    try {
      const newMsg = await sendMessage(
        id,
        msgText,
        [],
        replyingTo?._id || null,
      );
      setMessages((prev) => [...prev, newMsg]);
      setReplyingTo(null); // Сбрасываем ответ
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendImages = async () => {
    if ((!pendingText.trim() && pendingImages.length === 0) || !id) return;
    try {
      const newMsg = await sendMessage(
        id,
        pendingText,
        pendingImages,
        replyingTo?._id || null,
      );
      setMessages((prev) => [...prev, newMsg]);
      setIsUploadModalOpen(false);
      setPendingImages([]);
      setPendingText("");
      setReplyingTo(null);
    } catch (err) {
      alert("Ошибка при отправке");
    }
  };

  const handleSaveEdit = async () => {
    if (!editingMessage || !id || !editText.trim()) return;
    try {
      const updated = await editMessage(
        id,
        editingMessage._id,
        editText.trim(),
      );
      setMessages((prev) =>
        prev.map((m) => (m._id === updated._id ? updated : m)),
      );
      setEditingMessage(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMessageClick = (msgId: string) => {
    setActiveMenuId(null); // Закрываем контекстное меню
    setConfirmAction({ type: "message", id: msgId });
  };
  const handleDeleteChatClick = () => {
    setShowUserInfo(false); // Закрываем инфо профиля
    setConfirmAction({ type: "chat" });
  };

  const handleWallpaperUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    setUploadingWallpaper(true);
    try {
      const url = await uploadImage(file);
      const updated = await updateWallpaper(id, url);
      setConversation(updated);
    } catch (err) {
      alert("Ошибка при загрузке обоев");
    } finally {
      setUploadingWallpaper(false);
    }
  };
  const executeDelete = async () => {
    if (!confirmAction || !id) return;

    try {
      if (confirmAction.type === "message" && confirmAction.id) {
        const updated = await deleteMessage(id, confirmAction.id);
        setMessages((prev) =>
          prev.map((m) => (m._id === updated._id ? updated : m)),
        );
      } else if (confirmAction.type === "chat") {
        await deleteConversation(id);
        navigate("/messages");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setConfirmAction(null); // Закрываем модалку в любом случае
    }
  };
  return (
    <div className={styles.page}>
      {/* ШАПКА */}
      <div className={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link to="/messages" className={styles.backBtn}>
            <ArrowLeft size={24} />
          </Link>
          {otherUser && (
            <div
              className={styles.userLink}
              onClick={() => setShowUserInfo(true)}
            >
              <div className={styles.avatar}>
                {otherUser.avatarUrl ? (
                  <img src={otherUser.avatarUrl} alt={otherUser.name} />
                ) : (
                  otherUser.name[0].toUpperCase()
                )}
              </div>
              <div className={styles.userInfo}>
                <div className={styles.userName}>
                  {otherUser.name}
                  {otherUser.isVerifiedBadge && <VerifiedBadge size={14} />}
                </div>
                <span className={styles.userStatus}>
                  @{otherUser.username || "user"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* СООБЩЕНИЯ */}
      <div
        className={styles.messages}
        style={
          conversation?.wallpaper
            ? {
                backgroundImage: `url(${conversation.wallpaper})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {}
        }
      >
        {loading && (
          <div style={{ textAlign: "center", color: "#fff" }}>Загрузка...</div>
        )}

        {messages.map((m) => {
          const isMe = m.sender === user?._id;
          return (
            <div
              key={m._id}
              className={`${styles.messageWrapper} ${isMe ? styles.messageWrapperMe : styles.messageWrapperThem}`}
            >
              <div
                className={`${styles.bubble} ${isMe ? styles.bubbleMe : styles.bubbleThem} ${m.isDeleted ? styles.bubbleDeleted : ""}`}
                onClick={(e) => {
                  if (!m.isDeleted) {
                    e.stopPropagation();
                    setActiveMenuId(activeMenuId === m._id ? null : m._id);
                  }
                }}
              >
                {/* ЦИТАТА (ОТВЕТ НА СООБЩЕНИЕ) */}
                {m.replyTo && !m.isDeleted && (
                  <div className={styles.replyQuote}>
                    <div className={styles.replyQuoteName}>
                      {m.replyTo.sender === user?._id ? "Вы" : otherUser?.name}
                    </div>
                    <div className={styles.replyQuoteText}>
                      {m.replyTo.isDeleted
                        ? "Сообщение удалено"
                        : m.replyTo.text || "Фотография"}
                    </div>
                  </div>
                )}

                {/* КАРТИНКИ */}
                {m.imageUrls && m.imageUrls.length > 0 && !m.isDeleted && (
                  <div className={styles.msgImagesGrid}>
                    {m.imageUrls.map((url, i) => (
                      <img
                        key={i}
                        src={url}
                        alt="Вложение"
                        className={styles.msgImage}
                      />
                    ))}
                  </div>
                )}

                {/* ТЕКСТ */}
                {m.text && <div className={styles.msgText}>{m.text}</div>}

                {m.isEdited && !m.isDeleted && (
                  <span className={styles.editedMark}>(изм.)</span>
                )}

                {/* КОНТЕКСТНОЕ МЕНЮ (Появляется по клику) */}
                {activeMenuId === m._id && !m.isDeleted && (
                  <div
                    className={`${styles.messageMenu} ${isMe ? styles.menuRight : styles.menuLeft}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => {
                        setReplyingTo(m);
                        setActiveMenuId(null);
                      }}
                    >
                      <Reply size={14} /> Ответить
                    </button>
                    {isMe && (
                      <>
                        {!m.imageUrls?.length && (
                          <button
                            onClick={() => {
                              setEditingMessage(m);
                              setEditText(m.text);
                              setActiveMenuId(null);
                            }}
                          >
                            <Edit2 size={14} /> Изменить
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteMessageClick(m._id)}
                          className={styles.menuDanger}
                        >
                          <Trash2 size={14} /> Удалить
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className={`${styles.time} ${!isMe ? styles.timeThem : ""}`}>
                {new Date(m.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ПЛАШКА ОТВЕТА НАД ИНПУТОМ */}
      {replyingTo && (
        <div className={styles.replyPreview}>
          <div className={styles.replyPreviewContent}>
            <div className={styles.replyPreviewName}>
              {replyingTo.sender === user?._id ? "Вы" : otherUser?.name}
            </div>
            <div className={styles.replyPreviewText}>
              {replyingTo.text || "Фотография"}
            </div>
          </div>
          <button
            className={styles.closeReplyBtn}
            onClick={() => setReplyingTo(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ФОРМА ВВОДА */}
      <form onSubmit={handleSendText} className={styles.form}>
        <button
          type="button"
          className={styles.attachBtn}
          onClick={() => setIsUploadModalOpen(true)}
        >
          <Paperclip size={20} />
        </button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Написать сообщение..."
          className={styles.input}
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className={styles.sendBtn}
        >
          <Send size={20} />
        </button>
      </form>

      {/* МОДАЛКА ОТПРАВКИ ФОТО */}
      {isUploadModalOpen && (
        <div
          className={styles.modalOverlay}
          onClick={() => setIsUploadModalOpen(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3>Отправить фото</h3>
              <button onClick={() => setIsUploadModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <MultiImageUploader
                values={pendingImages}
                onChange={setPendingImages}
                maxImages={6}
              />
              <input
                type="text"
                value={pendingText}
                onChange={(e) => setPendingText(e.target.value)}
                placeholder="Подпись к фото..."
                className={styles.input}
                style={{ width: "100%", marginTop: 16 }}
              />
              <button
                onClick={handleSendImages}
                disabled={pendingImages.length === 0 && !pendingText.trim()}
                className={styles.applyBtn}
                style={{ marginTop: 16 }}
              >
                Отправить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА ИНФО О ПОЛЬЗОВАТЕЛЕ И ОБОИ */}
      {showUserInfo && otherUser && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowUserInfo(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3>Информация</h3>
              <button onClick={() => setShowUserInfo(false)}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.profileInfo}>
                <Link
                  to={`/profile/${otherUser._id}`}
                  onClick={() => setShowUserInfo(false)}
                >
                  <div className={styles.bigAvatar}>
                    {otherUser.avatarUrl ? (
                      <img src={otherUser.avatarUrl} alt="" />
                    ) : (
                      otherUser.name[0]
                    )}
                  </div>
                </Link>
                <h2>{otherUser.name}</h2>
                <p>@{otherUser.username || "user"}</p>
              </div>

              <div className={styles.wallpaperSection}>
                <h4>Оформление чата</h4>

                <input
                  type="file"
                  accept="image/*"
                  ref={wallpaperInputRef}
                  style={{ display: "none" }}
                  onChange={handleWallpaperUpload}
                />

                <button
                  onClick={() => {
                    if (user?.subscriptionTier !== "plus") {
                      setShowSubscriptionModal(true);
                      return;
                    }
                    wallpaperInputRef.current?.click();
                  }}
                  className={styles.applyBtn}
                  disabled={uploadingWallpaper}
                >
                  {uploadingWallpaper
                    ? "Загрузка..."
                    : "Загрузить обои с устройства"}
                </button>
              </div>

              <button
                onClick={handleDeleteChatClick}
                className={styles.deleteChatBtn}
              >
                Удалить чат (только для меня)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА РЕДАКТИРОВАНИЯ */}
      {editingMessage && (
        <div
          className={styles.modalOverlay}
          onClick={() => setEditingMessage(null)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, marginBottom: 16 }}>Редактировать</h3>
            <input
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className={styles.input}
              style={{ width: "100%", marginBottom: 16 }}
            />
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setEditingMessage(null)}
                className={styles.modalCancelBtn}
              >
                Отмена
              </button>
              <button
                onClick={handleSaveEdit}
                className={styles.applyBtn}
                style={{ flex: 1, padding: "12px" }}
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmAction && (
        <ConfirmModal
          title={
            confirmAction.type === "chat"
              ? "Удалить чат?"
              : "Удалить сообщение?"
          }
          message={
            confirmAction.type === "chat"
              ? "Этот чат пропадет из вашего списка. Собеседник сохранит историю сообщений."
              : "Вы уверены, что хотите удалить это сообщение? Оно будет удалено для всех."
          }
          onConfirm={executeDelete}
          onCancel={() => setConfirmAction(null)}
        />
      )}
      {showSubscriptionModal && (
        <SubscriptionModal onClose={() => setShowSubscriptionModal(false)} />
      )}
    </div>
  );
};

export default ChatRoom;
