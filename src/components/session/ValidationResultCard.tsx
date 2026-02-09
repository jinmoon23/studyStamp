import { StyleSheet, View } from 'react-native';
import { Card, Text, useTheme, Icon, Button, Divider } from 'react-native-paper';
import type { SessionValidation } from '@/src/types';

interface ValidationResultCardProps {
  validation: SessionValidation;
  sessionHash: string | null;
  onRecordOnChain?: () => void;
  onDismiss?: () => void;
  isRecording?: boolean;
}

const CHECK_LABELS: Record<string, string> = {
  durationMatch: '학습 시간 충족',
  gpsConsistency: 'GPS 위치 일관성',
  noMockDetected: '모의 위치 미감지',
  noSpeedAnomaly: '이동 속도 정상',
  minSamplesReached: 'GPS 샘플 수 충족',
  accuracyStable: 'GPS 정확도 안정',
};

export default function ValidationResultCard({
  validation,
  sessionHash,
  onRecordOnChain,
  onDismiss,
  isRecording,
}: ValidationResultCardProps) {
  const theme = useTheme();
  const { isValid, checks, failReasons } = validation;

  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Card.Content>
        {/* Header */}
        <View style={styles.header}>
          <Icon
            source={isValid ? 'check-circle' : 'alert-circle'}
            size={40}
            color={isValid ? theme.colors.secondary : theme.colors.error}
          />
          <Text
            variant="titleLarge"
            style={{
              fontWeight: '700',
              marginTop: 8,
              color: isValid ? theme.colors.secondary : theme.colors.error,
            }}
          >
            {isValid ? '세션 검증 완료' : '검증 실패'}
          </Text>
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
          >
            {isValid
              ? '학습 데이터가 유효합니다. 블록체인에 기록할 수 있습니다.'
              : '일부 검증 항목을 통과하지 못했습니다.'}
          </Text>
        </View>

        <Divider style={{ marginVertical: 16 }} />

        {/* Check items */}
        <View style={styles.checkList}>
          {Object.entries(checks).map(([key, passed]) => (
            <View key={key} style={styles.checkItem}>
              <Icon
                source={passed ? 'check-circle-outline' : 'close-circle-outline'}
                size={18}
                color={passed ? theme.colors.secondary : theme.colors.error}
              />
              <Text
                variant="bodyMedium"
                style={{
                  marginLeft: 8,
                  color: passed ? theme.colors.onSurface : theme.colors.error,
                }}
              >
                {CHECK_LABELS[key] ?? key}
              </Text>
            </View>
          ))}
        </View>

        {/* Fail reasons */}
        {failReasons.length > 0 && (
          <View style={[styles.failBox, { backgroundColor: theme.colors.errorContainer }]}>
            {failReasons.map((reason, i) => (
              <Text
                key={i}
                variant="bodySmall"
                style={{ color: theme.colors.onErrorContainer }}
              >
                • {reason}
              </Text>
            ))}
          </View>
        )}

        {/* Session Hash */}
        {isValid && sessionHash && (
          <View style={[styles.hashBox, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              세션 해시
            </Text>
            <Text
              variant="bodySmall"
              style={{ fontFamily: 'SpaceMono', color: theme.colors.onSurface, marginTop: 2 }}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {sessionHash}
            </Text>
          </View>
        )}
      </Card.Content>

      <Card.Actions style={styles.actions}>
        <Button mode="text" onPress={onDismiss}>
          닫기
        </Button>
        {isValid && onRecordOnChain && (
          <Button
            mode="contained"
            icon="ethereum"
            onPress={onRecordOnChain}
            loading={isRecording}
            disabled={isRecording}
          >
            블록체인에 기록
          </Button>
        )}
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    margin: 16,
  },
  header: {
    alignItems: 'center',
    paddingTop: 8,
  },
  checkList: {
    gap: 8,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  failBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    gap: 4,
  },
  hashBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
  },
  actions: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
});
