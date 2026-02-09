import type { StudySession, SessionValidation, StudySpot } from '@/src/types';
import { MIN_SESSION_DURATION, MIN_GPS_SAMPLES } from '@/src/types';
import { validateGpsSnapshots } from '@/src/services/location/validation';

// ============================================
// Off-chain Session Validation
// Runs locally for MVP; will move to Cloud Functions
// ============================================

/**
 * Validate a completed study session off-chain
 * Checks duration, GPS data quality, and spoofing indicators
 */
export async function validateSession(
  session: StudySession,
  spot: StudySpot | null
): Promise<SessionValidation> {
  const checks = {
    durationMatch: false,
    gpsConsistency: false,
    noMockDetected: false,
    noSpeedAnomaly: false,
    minSamplesReached: false,
    accuracyStable: false,
  };
  const failReasons: string[] = [];

  // 1. Duration check
  if (session.duration >= MIN_SESSION_DURATION) {
    checks.durationMatch = true;
  } else {
    failReasons.push(`학습 시간 부족: ${Math.floor(session.duration / 60)}분 (최소 ${MIN_SESSION_DURATION / 60}분)`);
  }

  // 2. Minimum GPS samples
  if (session.gpsSnapshots.length >= MIN_GPS_SAMPLES) {
    checks.minSamplesReached = true;
  } else {
    failReasons.push(`GPS 샘플 부족: ${session.gpsSnapshots.length}개 (최소 ${MIN_GPS_SAMPLES}개)`);
  }

  // 3. Mock detection
  const hasMocked = session.gpsSnapshots.some((s) => s.mocked);
  if (!hasMocked) {
    checks.noMockDetected = true;
  } else {
    failReasons.push('모의 위치(mock location) 감지됨');
  }

  // 4-6. GPS validation (consistency, speed, accuracy)
  if (spot && session.gpsSnapshots.length > 0) {
    const gpsResult = validateGpsSnapshots(session.gpsSnapshots, spot);

    if (gpsResult.isValid) {
      checks.gpsConsistency = true;
      checks.noSpeedAnomaly = true;
      checks.accuracyStable = true;
    } else {
      for (const issue of gpsResult.issues) {
        if (issue.includes('비정상 이동')) {
          failReasons.push(issue);
        } else if (issue.includes('정확도 급변')) {
          failReasons.push(issue);
        } else if (issue.includes('범위 밖')) {
          checks.gpsConsistency = false;
          failReasons.push(issue);
        } else {
          failReasons.push(issue);
        }
      }

      // Set individual checks based on issues
      if (!gpsResult.issues.some((i) => i.includes('범위 밖'))) {
        checks.gpsConsistency = true;
      }
      if (!gpsResult.issues.some((i) => i.includes('비정상 이동'))) {
        checks.noSpeedAnomaly = true;
      }
      if (!gpsResult.issues.some((i) => i.includes('정확도 급변'))) {
        checks.accuracyStable = true;
      }
    }
  } else {
    // No spot data or no GPS - mark GPS checks as passed with warning
    checks.gpsConsistency = true;
    checks.noSpeedAnomaly = true;
    checks.accuracyStable = true;
    if (session.gpsSnapshots.length === 0) {
      failReasons.push('GPS 데이터 없음');
      checks.gpsConsistency = false;
    }
  }

  const isValid = Object.values(checks).every(Boolean);

  return {
    isValid,
    checks,
    failReasons,
    validatedAt: Date.now(),
  };
}
