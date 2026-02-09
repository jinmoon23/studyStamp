import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { ko } from 'date-fns/locale';

/**
 * Format seconds into HH:MM:SS display
 */
export function formatTimer(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Format seconds into human readable duration (e.g., "2시간 30분")
 */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours === 0) {
    return `${minutes}분`;
  }
  if (minutes === 0) {
    return `${hours}시간`;
  }
  return `${hours}시간 ${minutes}분`;
}

/**
 * Format total seconds to hours with one decimal
 */
export function formatHours(totalSeconds: number): string {
  return (totalSeconds / 3600).toFixed(1);
}

/**
 * Format timestamp to relative date string
 */
export function formatRelativeDate(timestamp: number): string {
  const date = new Date(timestamp);
  if (isToday(date)) return '오늘';
  if (isYesterday(date)) return '어제';
  return formatDistanceToNow(date, { addSuffix: true, locale: ko });
}

/**
 * Format timestamp to date string
 */
export function formatDate(timestamp: number, pattern: string = 'yyyy.MM.dd'): string {
  return format(new Date(timestamp), pattern, { locale: ko });
}

/**
 * Format timestamp to time string
 */
export function formatTime(timestamp: number): string {
  return format(new Date(timestamp), 'HH:mm', { locale: ko });
}

/**
 * Truncate Ethereum address for display
 */
export function truncateAddress(address: string, chars: number = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Format transaction hash for display
 */
export function truncateTxHash(hash: string, chars: number = 6): string {
  if (!hash) return '';
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

/**
 * Format distance in meters
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Format streak count
 */
export function formatStreak(days: number): string {
  return `${days}일 연속`;
}
