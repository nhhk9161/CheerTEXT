export const EXPIRY_HOURS = 2;
export const EXPIRY_MS = EXPIRY_HOURS * 60 * 60 * 1000;

export const getExpiryTime = (liveOffAt: number): number => {
  return liveOffAt + EXPIRY_MS;
};

export const getRemainingText = (expiryAt: number): string => {
  const remaining = expiryAt - Date.now();
  if (remaining <= 0) return '곧 삭제됩니다';
  const hours = Math.floor(remaining / (60 * 60 * 1000));
  const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  if (hours > 0) return `${hours}시간 ${minutes}분 후 자동 삭제`;
  return `${minutes}분 후 자동 삭제`;
};

export const isExpired = (expiryAt: number): boolean => {
  return Date.now() > expiryAt;
};
