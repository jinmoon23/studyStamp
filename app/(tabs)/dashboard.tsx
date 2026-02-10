import { useBlockchain } from '@/src/hooks/useBlockchain';
import { openTxOnExplorer } from '@/src/services/blockchain/contracts';
import { useAuthStore } from '@/src/stores/authStore';
import { useSessionStore } from '@/src/stores/sessionStore';
import { BADGE_LABELS, BADGE_THRESHOLDS, type BadgeType } from '@/src/types';
import { formatDuration, formatHours, formatRelativeDate } from '@/src/utils/formatters';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Divider, Icon, Surface, Text, useTheme } from 'react-native-paper';

const BADGE_ICONS: Record<BadgeType, string> = {
  HOURS_100: 'medal-outline',
  HOURS_500: 'trophy-outline',
  HOURS_1000: 'crown-outline',
  IMPOSTOR_HUNTER: 'magnify',
  CREW_VETERAN: 'account-group',
};

const BADGE_COLORS: Record<BadgeType, string> = {
  HOURS_100: '#CD7F32',
  HOURS_500: '#C0C0C0',
  HOURS_1000: '#FFD700',
  IMPOSTOR_HUNTER: '#E53935',
  CREW_VETERAN: '#1E88E5',
};

export default function DashboardScreen() {
  const theme = useTheme();
  const { user } = useAuthStore();
  const { recentSessions } = useSessionStore();
  const { mintBadge, isMinting } = useBlockchain();

  const totalSeconds = user?.totalStudySeconds ?? 0;
  const streakDays = user?.streakDays ?? 0;
  const sessionCount = recentSessions.length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Overview Stats */}
      <View style={styles.statsGrid}>
        <Surface style={[styles.statItem, { backgroundColor: theme.colors.primaryContainer }]} elevation={1}>
          <Icon source="clock-outline" size={28} color={theme.colors.primary} />
          <Text variant="headlineSmall" style={{ fontWeight: '700', color: theme.colors.onPrimaryContainer }}>
            {formatHours(totalSeconds)}h
          </Text>
          <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer }}>총 학습</Text>
        </Surface>

        <Surface style={[styles.statItem, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={1}>
          <Icon source="fire" size={28} color={theme.colors.tertiary} />
          <Text variant="headlineSmall" style={{ fontWeight: '700', color: theme.colors.onTertiaryContainer }}>
            {streakDays}
          </Text>
          <Text variant="labelSmall" style={{ color: theme.colors.onTertiaryContainer }}>연속일</Text>
        </Surface>

        <Surface style={[styles.statItem, { backgroundColor: theme.colors.secondaryContainer }]} elevation={1}>
          <Icon source="notebook-outline" size={28} color={theme.colors.secondary} />
          <Text variant="headlineSmall" style={{ fontWeight: '700', color: theme.colors.onSecondaryContainer }}>
            {sessionCount}
          </Text>
          <Text variant="labelSmall" style={{ color: theme.colors.onSecondaryContainer }}>세션</Text>
        </Surface>
      </View>

      {/* Badge Gallery */}
      <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
        마일스톤 배지
      </Text>
      <View style={styles.badgeRow}>
        {(Object.keys(BADGE_THRESHOLDS) as BadgeType[]).map((badgeType) => {
          const threshold = BADGE_THRESHOLDS[badgeType];
          const earned = totalSeconds >= threshold;
          const progress = Math.min(totalSeconds / threshold, 1);

          return (
            <Surface
              key={badgeType}
              style={[
                styles.badgeCard,
                {
                  backgroundColor: earned ? theme.colors.surface : theme.colors.surfaceVariant,
                  opacity: earned ? 1 : 0.6,
                },
              ]}
              elevation={earned ? 3 : 0}
            >
              <Icon
                source={BADGE_ICONS[badgeType]}
                size={36}
                color={earned ? BADGE_COLORS[badgeType] : theme.colors.onSurfaceVariant}
              />
              <Text
                variant="labelMedium"
                style={{
                  fontWeight: '700',
                  color: earned ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
                  textAlign: 'center',
                  marginTop: 4,
                }}
              >
                {BADGE_LABELS[badgeType]}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {earned ? '획득!' : `${Math.round(progress * 100)}%`}
              </Text>
              {earned && (
                <Button
                  compact
                  mode="text"
                  style={{ marginTop: 4 }}
                  onPress={() => mintBadge(badgeType)}
                  loading={isMinting}
                  disabled={isMinting}
                >
                  Mint SBT
                </Button>
              )}
            </Surface>
          );
        })}
      </View>

      {/* Recent Sessions */}
      <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
        최근 세션
      </Text>
      {recentSessions.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <Icon source="history" size={40} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
              아직 학습 기록이 없습니다
            </Text>
          </Card.Content>
        </Card>
      ) : (
        <Card style={styles.historyCard}>
          <Card.Content>
            {recentSessions.slice(0, 10).map((session, index) => (
              <View key={session.id}>
                {index > 0 && <Divider style={{ marginVertical: 8 }} />}
                <View style={styles.historyItem}>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                      {session.locationName}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {formatRelativeDate(session.startTime)} · {formatDuration(session.duration)}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.historyStatus}
                    onPress={() => session.onChain?.txHash && openTxOnExplorer(session.onChain.txHash)}
                    disabled={!session.onChain?.txHash}
                  >
                    {session.onChain ? (
                      <Icon source="link-variant" size={16} color={theme.colors.primary} />
                    ) : session.validation?.isValid ? (
                      <Icon source="check-circle-outline" size={16} color={theme.colors.secondary} />
                    ) : (
                      <Icon source="clock-outline" size={16} color={theme.colors.onSurfaceVariant} />
                    )}
                  </Pressable>
                </View>
              </View>
            ))}
          </Card.Content>
        </Card>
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
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    gap: 2,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  badgeCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    gap: 2,
  },
  emptyCard: {
    borderRadius: 16,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  historyCard: {
    borderRadius: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyStatus: {
    marginLeft: 8,
  },
});
