import api from "./axios";

export const getVapidPublicKey = async (): Promise<string> => {
  const { data } = await api.get("/push/vapid-public-key");
  return data.publicKey;
};

export const subscribeToPush = async (subscription: PushSubscriptionJSON) => {
  await api.post("/push/subscribe", subscription);
};

export const unsubscribeFromPush = async (endpoint: string) => {
  await api.post("/push/unsubscribe", { endpoint });
};
