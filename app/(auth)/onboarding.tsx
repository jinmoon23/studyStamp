import { useState } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import { Text, Button, useTheme, Icon } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '@/src/stores/authStore';

const { width } = Dimensions.get('window');

interface OnboardingStep {
  icon: string;
  title: string;
  description: string;
}

const STEPS: OnboardingStep[] = [
  {
    icon: 'map-marker-check',
    title: '학습 장소에서 체크인',
    description:
      '카페, 도서관 등 실제 학습 장소에 도착하면\nGPS로 자동 감지하고 체크인합니다.',
  },
  {
    icon: 'timer-outline',
    title: '학습 시간 추적',
    description:
      '타이머로 학습 시간을 측정하고\n백그라운드에서도 위치를 검증합니다.',
  },
  {
    icon: 'ethereum',
    title: '블록체인에 영구 기록',
    description:
      '검증된 학습 기록을 이더리움 Sepolia 테스트넷에\n해시로 저장하여 위변조 불가능한 증명을 만듭니다.',
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const [currentStep, setCurrentStep] = useState(0);
  const { setOnboardingComplete } = useAuthStore();

  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;

  function handleNext() {
    if (isLast) {
      setOnboardingComplete(true);
      router.replace('/(auth)/login');
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }

  function handleSkip() {
    setOnboardingComplete(true);
    router.replace('/(auth)/login');
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Skip */}
      <View style={styles.skipRow}>
        <Button mode="text" onPress={handleSkip} compact>
          건너뛰기
        </Button>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View
          style={[styles.iconCircle, { backgroundColor: theme.colors.primaryContainer }]}
        >
          <Icon source={step.icon} size={64} color={theme.colors.primary} />
        </View>

        <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onBackground }]}>
          {step.title}
        </Text>
        <Text variant="bodyLarge" style={[styles.description, { color: theme.colors.onSurfaceVariant }]}>
          {step.description}
        </Text>
      </View>

      {/* Indicators */}
      <View style={styles.indicators}>
        {STEPS.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor:
                  index === currentStep
                    ? theme.colors.primary
                    : theme.colors.outlineVariant,
                width: index === currentStep ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      {/* Action */}
      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={handleNext}
          style={styles.nextButton}
          contentStyle={styles.nextButtonContent}
          labelStyle={{ fontSize: 16, fontWeight: '700' }}
        >
          {isLast ? '시작하기' : '다음'}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    textAlign: 'center',
    lineHeight: 24,
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  actions: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  nextButton: {
    borderRadius: 28,
  },
  nextButtonContent: {
    height: 52,
  },
});
