import { useLocation } from '@/src/hooks/useLocation';
import { useAuthStore } from '@/src/stores/authStore';
import { useSessionStore } from '@/src/stores/sessionStore';
import { formatDuration } from '@/src/utils/formatters';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Icon, Surface, Text, useTheme } from 'react-native-paper';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentSession } = useSessionStore();
  const { nearbySpots, checkedInSpot, isLoading, isCheckingIn, refreshLocation, checkIn, checkOut } = useLocation();

  useEffect(() => {
    refreshLocation();
  }, []);

  const totalStudySeconds = user?.totalStudySeconds ?? 0;
  const streakDays = user?.streakDays ?? 0;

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

      {/* Nearby Study Spots */}
      <View style={styles.sectionHeader}>
        <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onBackground }}>
          근처 학습 장소
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          반경 500m 이내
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

      {nearbySpots.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <Icon source="map-marker-off" size={48} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
              근처에 등록된 학습 장소가 없습니다
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4, textAlign: 'center' }}>
              위치 권한을 허용하고{'\n'}학습 장소 근처에서 앱을 열어주세요
            </Text>
            <Button
              mode="outlined"
              style={{ marginTop: 16 }}
              icon="crosshairs-gps"
              onPress={refreshLocation}
              loading={isLoading}
            >
              위치 새로고침
            </Button>
          </Card.Content>
        </Card>
      ) : (
        nearbySpots.map((spot) => {
          const isCheckedIn = checkedInSpot?.id === spot.id;
          return (
            <Card key={spot.id} style={styles.spotCard}>
              <Card.Content>
                <View style={styles.spotHeader}>
                  <View style={{ flex: 1 }}>
                    <Text variant="titleMedium" style={{ fontWeight: '600' }}>{spot.name}</Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {spot.address}
                    </Text>
                  </View>
                  <Chip compact icon="map-marker">
                    {spot.category}
                  </Chip>
                </View>
              </Card.Content>
              <Card.Actions>
                {isCheckedIn ? (
                  <Button mode="outlined" icon="check" disabled>
                    체크인됨
                  </Button>
                ) : (
                  <Button
                    mode="contained"
                    icon="login"
                    onPress={() => checkIn(spot)}
                    loading={isCheckingIn}
                    disabled={isCheckingIn || !!checkedInSpot}
                  >
                    체크인
                  </Button>
                )}
              </Card.Actions>
            </Card>
          );
        })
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
