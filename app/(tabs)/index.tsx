import { useLocation } from '@/src/hooks/useLocation';
import { haversineDistance } from '@/src/services/location/validation';
import { useAuthStore } from '@/src/stores/authStore';
import { useSessionStore } from '@/src/stores/sessionStore';
import { useStudySpotStore } from '@/src/stores/studySpotStore';
import { formatDuration } from '@/src/utils/formatters';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Icon, Surface, Text, useTheme } from 'react-native-paper';

const CATEGORY_LABELS: Record<string, string> = {
  cafe: '카페',
  library: '도서관',
  coworking: '코워킹',
  other: '기타',
};

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentSession } = useSessionStore();
  const { mySpots } = useStudySpotStore();
  const { checkedInSpot, currentLocation, isLoading, isCheckingIn, refreshLocation, checkIn, checkOut } = useLocation();

  const totalStudySeconds = user?.totalStudySeconds ?? 0;
  const streakDays = user?.streakDays ?? 0;

  // Calculate distances to user-registered spots
  const spotsWithDistance = useMemo(() => {
    if (!currentLocation) return mySpots.filter((s) => s.isActive).map((s) => ({ ...s, distance: null as number | null }));
    return mySpots
      .filter((s) => s.isActive)
      .map((s) => ({
        ...s,
        distance: haversineDistance(currentLocation.latitude, currentLocation.longitude, s.latitude, s.longitude),
      }))
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  }, [mySpots, currentLocation]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <Surface style={[styles.statCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={1}>
          <Icon source="clock-outline" size={24} color={theme.colors.onPrimaryContainer} />
          <Text variant="titleLarge" style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}>
            {formatDuration(totalStudySeconds)}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onPrimaryContainer }}>
            총 학습시간
          </Text>
        </Surface>
        <Surface style={[styles.statCard, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={1}>
          <Icon source="fire" size={24} color={theme.colors.onTertiaryContainer} />
          <Text variant="titleLarge" style={{ color: theme.colors.onTertiaryContainer, fontWeight: '700' }}>
            {streakDays}일
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onTertiaryContainer }}>
            연속 학습
          </Text>
        </Surface>
      </View>

      {/* Current Session Banner */}
      {currentSession && (
        <Card style={[styles.sessionBanner, { backgroundColor: theme.colors.secondaryContainer }]}>
          <Card.Content style={styles.sessionBannerContent}>
            <Icon source="timer-sand" size={20} color={theme.colors.onSecondaryContainer} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSecondaryContainer, flex: 1, marginLeft: 8 }}>
              학습 세션 진행 중...
            </Text>
            <Chip compact textStyle={{ fontSize: 12 }} onPress={() => router.push('/(tabs)/timer')}>타이머로 이동</Chip>
          </Card.Content>
        </Card>
      )}

      {/* My Study Spots */}
      <View style={styles.sectionHeader}>
        <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onBackground }}>
          내 학습 장소
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {spotsWithDistance.length}개 등록
        </Text>
      </View>

      {/* Checked-in Banner */}
      {checkedInSpot && !currentSession && (
        <Card style={[styles.checkedInBanner, { backgroundColor: theme.colors.secondaryContainer }]}>
          <Card.Content style={styles.sessionBannerContent}>
            <Icon source="map-marker-check" size={20} color={theme.colors.onSecondaryContainer} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSecondaryContainer, fontWeight: '600' }}>
                {checkedInSpot.name}에 체크인됨
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSecondaryContainer }}>
                타이머 탭에서 학습을 시작하세요
              </Text>
            </View>
            <Button compact mode="text" onPress={checkOut}>체크아웃</Button>
          </Card.Content>
        </Card>
      )}

      {spotsWithDistance.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <Icon source="map-marker-plus" size={48} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
              등록된 학습 장소가 없습니다
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4, textAlign: 'center' }}>
              지도 탭에서 자주 가는 학습 장소를 등록하세요
            </Text>
            <Button
              mode="contained"
              style={{ marginTop: 16 }}
              icon="map-marker-radius"
              onPress={() => router.push('/(tabs)/map' as any)}
            >
              지도에서 등록하기
            </Button>
          </Card.Content>
        </Card>
      ) : (
        spotsWithDistance.map((spot) => {
          const isCheckedIn = checkedInSpot?.id === spot.id;
          const withinRange = spot.distance !== null && spot.distance <= spot.radius + 50;
          const distLabel = spot.distance !== null
            ? spot.distance < 1000 ? `${Math.round(spot.distance)}m` : `${(spot.distance / 1000).toFixed(1)}km`
            : '거리 계산 중';

          return (
            <Card key={spot.id} style={styles.spotCard}>
              <Card.Content>
                <View style={styles.spotHeader}>
                  <View style={{ flex: 1 }}>
                    <Text variant="titleMedium" style={{ fontWeight: '600' }}>{spot.name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 }}>
                      <Chip compact icon="map-marker" textStyle={{ fontSize: 11 }}>
                        {CATEGORY_LABELS[spot.category] ?? spot.category}
                      </Chip>
                      <Text variant="bodySmall" style={{ color: withinRange ? theme.colors.primary : theme.colors.onSurfaceVariant }}>
                        {distLabel}
                      </Text>
                    </View>
                  </View>
                </View>
              </Card.Content>
              <Card.Actions>
                {isCheckedIn ? (
                  <Button mode="outlined" icon="check" disabled>
                    체크인됨
                  </Button>
                ) : withinRange ? (
                  <Button
                    mode="contained"
                    icon="login"
                    onPress={() => checkIn(spot)}
                    loading={isCheckingIn}
                    disabled={isCheckingIn || !!checkedInSpot}
                  >
                    체크인
                  </Button>
                ) : (
                  <Button mode="outlined" icon="map-marker-off" disabled>
                    범위 밖
                  </Button>
                )}
              </Card.Actions>
            </Card>
          );
        })
      )}

      {/* Refresh Location */}
      {spotsWithDistance.length > 0 && (
        <Button
          mode="text"
          icon="crosshairs-gps"
          onPress={refreshLocation}
          loading={isLoading}
          style={{ marginTop: 8 }}
        >
          위치 새로고침
        </Button>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  sessionBanner: {
    marginBottom: 16,
    borderRadius: 12,
  },
  checkedInBanner: {
    marginBottom: 12,
    borderRadius: 12,
  },
  sessionBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  emptyCard: {
    borderRadius: 16,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  spotCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  spotHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
});
