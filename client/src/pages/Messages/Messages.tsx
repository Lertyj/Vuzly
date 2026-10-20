import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConversations, Conversation } from "../../api/chat";
import { useAuth } from "../../context/AuthContext";
import { MessageSquare } from "lucide-react";

const Messages = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <div style={{ padding: 40, textAlign: "center" }}>Загрузка...</div>;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>
        Сообщения
      </h1>

      {conversations.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: 40,
            color: "var( --text-tertiary)",
          }}
        >
          <MessageSquare
            size={48}
            style={{ margin: "0 auto 16px", opacity: 0.3 }}
          />
          <p>У вас пока нет диалогов</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {conversations.map((conv) => {
            const otherUser = conv.participants.find(
              (p) => p._id !== user?._id,
            );
            if (!otherUser) return null;

            return (
              <Link
                key={conv._id}
                to={`/messages/${conv._id}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: 16,
                  background: "var(--bg-surface)",
                  borderRadius: 12,
                  border: "1px solid var(--border-color)",
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "var(--text-primary)",
                    color: "var(--bg-surface)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    overflow: "hidden",
                  }}
                >
                  {otherUser.avatarUrl ? (
                    <img
                      src={otherUser.avatarUrl}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    otherUser.name[0]
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>
                    {otherUser.name}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      color: "var( --text-tertiary)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {conv.lastMessage ? conv.lastMessage.text : "Нет сообщений"}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Messages;
