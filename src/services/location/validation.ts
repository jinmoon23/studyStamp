import type { GpsSnapshot, StudySpot } from '@/src/types';
import { GEOFENCE_RADIUS, MAX_SPEED_KMH, MAX_ACCURACY_VARIANCE } from '@/src/types';

// ============================================
// Location Validation Utilities
// Client-side checks for GPS data quality
// ============================================

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * Returns distance in meters
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Check if a GPS coordinate is within a study spot's geofence
 */
export function isWithinGeofence(
  latitude: number,
  longitude: number,
  spot: StudySpot,
  toleranceMeters: number = 50
): boolean {
  const distance = haversineDistance(
    latitude,
    longitude,
    spot.latitude,
    spot.longitude
  );
  return distance <= spot.radius + toleranceMeters;
}

/**
 * Check if a location reading appears to be mocked/spoofed
 */
export function isMockedLocation(snapshot: GpsSnapshot): boolean {
  return snapshot.mocked === true;
}

/**
 * Calculate speed between two consecutive GPS snapshots
 * Returns speed in km/h
 */
export function calculateSpeed(
  prev: GpsSnapshot,
  curr: GpsSnapshot
): number {
  const distance = haversineDistance(
    prev.latitude,
    prev.longitude,
    curr.latitude,
    curr.longitude
  );
  const timeDiffSeconds = (curr.timestamp - prev.timestamp) / 1000;

  if (timeDiffSeconds <= 0) return 0;

  const speedMs = distance / timeDiffSeconds;
  return speedMs * 3.6; // Convert m/s to km/h
}

/**
 * Check if movement speed between two snapshots is suspicious
 */
export function isSpeedAnomaly(
  prev: GpsSnapshot,
  curr: GpsSnapshot,
  maxSpeedKmh: number = MAX_SPEED_KMH
): boolean {
  const speed = calculateSpeed(prev, curr);
  return speed > maxSpeedKmh;
}

/**
 * Check if GPS accuracy changed too drastically (potential spoofing indicator)
 */
export function isAccuracyAnomaly(
  prev: GpsSnapshot,
  curr: GpsSnapshot,
  maxVariance: number = MAX_ACCURACY_VARIANCE
): boolean {
  if (prev.accuracy === null || curr.accuracy === null) return false;
  return Math.abs(prev.accuracy - curr.accuracy) > maxVariance;
}

/**
 * Validate an array of GPS snapshots for a session
 * Returns validation issues found
 */
export function validateGpsSnapshots(
  snapshots: GpsSnapshot[],
  spot: StudySpot
): { isValid: boolean; issues: string[] } {
  const issues: string[] = [];

  if (snapshots.length === 0) {
    return { isValid: false, issues: ['GPS 데이터 없음'] };
  }

  // Check for mocked locations
  const mockedCount = snapshots.filter(isMockedLocation).length;
  if (mockedCount > 0) {
    issues.push(`모의 위치 감지: ${mockedCount}개 샘플`);
  }

  // Check first snapshot is within geofence
  const first = snapshots[0];
  if (!isWithinGeofence(first.latitude, first.longitude, spot)) {
    issues.push('시작 위치가 학습 장소 범위 밖');
  }

  // Check for speed anomalies
  for (let i = 1; i < snapshots.length; i++) {
    if (isSpeedAnomaly(snapshots[i - 1], snapshots[i])) {
      issues.push(`비정상 이동 감지 (샘플 ${i})`);
      break; // Report once
    }
  }

  // Check for accuracy anomalies
  for (let i = 1; i < snapshots.length; i++) {
    if (isAccuracyAnomaly(snapshots[i - 1], snapshots[i])) {
      issues.push(`정확도 급변 감지 (샘플 ${i})`);
      break;
    }
  }

  // Check last snapshot is still within geofence (with extra tolerance)
  if (snapshots.length > 1) {
    const last = snapshots[snapshots.length - 1];
    if (!isWithinGeofence(last.latitude, last.longitude, spot, 100)) {
      issues.push('종료 위치가 학습 장소 범위 밖');
    }
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}

/**
 * Find the nearest study spot from a list
 */
export function findNearestSpot(
  latitude: number,
  longitude: number,
  spots: StudySpot[]
): { spot: StudySpot; distance: number } | null {
  if (spots.length === 0) return null;

  let nearest: { spot: StudySpot; distance: number } | null = null;

  for (const spot of spots) {
    const distance = haversineDistance(latitude, longitude, spot.latitude, spot.longitude);
    if (!nearest || distance < nearest.distance) {
      nearest = { spot, distance };
    }
  }

  return nearest;
}
