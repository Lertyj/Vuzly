export const formatTimeAgo = (isoDate: string): string => {
  const diff = Date.now() - new Date(isoDate).getTime();
  const min = Math.floor(diff / 60000);

  if (min < 1) return "только что";
  if (min < 60) return `${min} мин.`;

  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} ч.`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} д.`;

  return new Date(isoDate).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
  });
};
