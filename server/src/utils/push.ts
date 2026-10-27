import webpush from "web-push";
import PushSubscription from "../models/PushSubscription";

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT as string,
  process.env.VAPID_PUBLIC_KEY as string,
  process.env.VAPID_PRIVATE_KEY as string,
);

export const sendPushNotification = async (
  userId: string,
  payload: { title: string; body: string; url?: string },
) => {
  try {
    const subscriptions = await PushSubscription.find({ user: userId });

    const notifications = subscriptions.map((sub) =>
      webpush
        .sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify(payload),
        )
        .catch((err) => {
          // Если подписка устарела (410 Gone), удаляем её из базы
          if (err.statusCode === 410) {
            console.log("Удаляем устаревшую подписку:", sub.endpoint);
            return sub.deleteOne();
          }
          console.error("Ошибка отправки push:", err);
        }),
    );

    await Promise.all(notifications);
  } catch (error) {
    console.error("Ошибка в sendPushNotification:", error);
  }
};
