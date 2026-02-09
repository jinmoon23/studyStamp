import { StyleSheet, View } from 'react-native';
import { Text, Button, Surface, useTheme, Icon, Card } from 'react-native-paper';
import { useSessionStore } from '@/src/stores/sessionStore';
import { useLocationStore } from '@/src/stores/locationStore';
import { formatTimer, formatDuration } from '@/src/utils/formatters';

export default function TimerScreen() {
  const theme = useTheme();
  const { timer, currentSession } = useSessionStore();
  const { checkedInSpot } = useLocationStore();

  const isActive = timer.isRunning;
  const isPaused = timer.isPaused;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Location Info */}
      <Card style={styles.locationCard}>
        <Card.Content style={styles.locationContent}>
          <Icon
            source={checkedInSpot ? 'map-marker-check' : 'map-marker-question'}
            size={20}
            color={checkedInSpot ? theme.colors.secondary : theme.colors.onSurfaceVariant}
          />
          <Text
            variant="bodyMedium"
            style={{ marginLeft: 8, color: checkedInSpot ? theme.colors.onSurface : theme.colors.onSurfaceVariant }}
          >
            {checkedInSpot ? checkedInSpot.name : '체크인한 장소가 없습니다'}
          </Text>
        </Card.Content>
      </Card>

      {/* Timer Display */}
      <View style={styles.timerSection}>
        <Surface
          style={[
            styles.timerCircle,
            {
              backgroundColor: isActive
                ? theme.colors.primaryContainer
                : theme.colors.surfaceVariant,
            },
          ]}
          elevation={2}
        >
          <Text
            variant="displayLarge"
            style={[
              styles.timerText,
              { color: isActive ? theme.colors.primary : theme.colors.onSurfaceVariant },
            ]}
          >
            {formatTimer(timer.elapsed)}
          </Text>
          {isActive && (
            <Text variant="bodySmall" style={{ color: theme.colors.onPrimaryContainer }}>
              학습 중...
            </Text>
          )}
          {!isActive && timer.elapsed === 0 && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              시작 버튼을 눌러주세요
            </Text>
          )}
        </Surface>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {!isActive ? (
          <Button
            mode="contained"
            icon="play"
            onPress={() => {}}
            style={styles.mainButton}
            contentStyle={styles.mainButtonContent}
            labelStyle={styles.mainButtonLabel}
            disabled={!checkedInSpot}
          >
            학습 시작
          </Button>
        ) : (
          <View style={styles.activeControls}>
            <Button
              mode="outlined"
              icon={isPaused ? 'play' : 'pause'}
              onPress={() => {}}
              style={styles.controlButton}
              contentStyle={styles.controlButtonContent}
            >
              {isPaused ? '재개' : '일시정지'}
            </Button>
            <Button
              mode="contained"
              icon="stop"
              onPress={() => {}}
              style={[styles.controlButton, { backgroundColor: theme.colors.error }]}
              contentStyle={styles.controlButtonContent}
            >
              학습 종료
            </Button>
          </View>
        )}

        {!checkedInSpot && !isActive && (
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 12 }}
          >
            홈 탭에서 학습 장소에 체크인한 후 시작할 수 있습니다
          </Text>
        )}
      </View>

      {/* Session Info */}
      {currentSession && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>장소</Text>
              <Text variant="bodyMedium">{currentSession.locationName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>GPS 샘플</Text>
              <Text variant="bodyMedium">{currentSession.gpsSnapshots.length}개</Text>
            </View>
          </Card.Content>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  locationCard: {
    borderRadius: 12,
    marginBottom: 24,
  },
  locationContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerCircle: {
    width: 260,
    height: 260,
    borderRadius: 130,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerText: {
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
  },
  controls: {
    paddingVertical: 24,
  },
  mainButton: {
    borderRadius: 28,
  },
  mainButtonContent: {
    height: 56,
  },
  mainButtonLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  activeControls: {
    flexDirection: 'row',
    gap: 12,
  },
  controlButton: {
    flex: 1,
    borderRadius: 16,
  },
  controlButtonContent: {
    height: 52,
  },
  infoCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
});
