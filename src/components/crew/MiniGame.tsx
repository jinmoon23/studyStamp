import type { DistractionTaskType } from '@/src/types/crew';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Icon, Surface, Text, useTheme } from 'react-native-paper';

// ============================================
// Mini Games for Impostor Distraction Tasks
// 3 types: swipe, tap, hold
// ============================================

interface MiniGameProps {
  taskType: DistractionTaskType;
  deadline: number;
  onComplete: () => void;
  onExpire: () => void;
}

export default function MiniGame({ taskType, deadline, onComplete, onExpire }: MiniGameProps) {
  const theme = useTheme();
  const [timeLeft, setTimeLeft] = useState(Math.max(0, Math.floor((deadline - Date.now()) / 1000)));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline, onExpire]);

  return (
    <Surface style={[styles.container, { backgroundColor: theme.colors.errorContainer }]} elevation={4}>
      <View style={styles.header}>
        <Icon source="alert-circle" size={18} color={theme.colors.error} />
        <Text variant="labelMedium" style={{ color: theme.colors.error, fontWeight: '700', marginLeft: 6 }}>
          비밀 미션
        </Text>
        <View style={{ flex: 1 }} />
        <Text variant="labelSmall" style={{ color: theme.colors.onErrorContainer, fontVariant: ['tabular-nums'] }}>
          {timeLeft}s
        </Text>
      </View>

      {taskType === 'tap' && <TapGame onComplete={onComplete} />}
      {taskType === 'swipe' && <SwipeGame onComplete={onComplete} />}
      {taskType === 'hold' && <HoldGame onComplete={onComplete} />}
    </Surface>
  );
}

// --- Tap Game: Tap the target 10 times ---
function TapGame({ onComplete }: { onComplete: () => void }) {
  const theme = useTheme();
  const [count, setCount] = useState(0);
  const TARGET = 10;
  const scale = useRef(new Animated.Value(1)).current;

  const handleTap = useCallback(() => {
    setCount((prev) => {
      const next = prev + 1;
      if (next >= TARGET) {
        onComplete();
      }
      return next;
    });

    Animated.sequence([
      Animated.timing(scale, { toValue: 0.85, duration: 50, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  }, [onComplete, scale]);

  return (
    <View style={styles.gameArea}>
      <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer, marginBottom: 12 }}>
        원을 {TARGET}번 탭하세요!
      </Text>
      <Pressable onPress={handleTap}>
        <Animated.View style={[styles.tapTarget, { backgroundColor: theme.colors.error, transform: [{ scale }] }]}>
          <Text variant="headlineMedium" style={{ color: '#fff', fontWeight: '700' }}>
            {count}/{TARGET}
          </Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}

// --- Swipe Game: Swipe in 4 directions ---
function SwipeGame({ onComplete }: { onComplete: () => void }) {
  const theme = useTheme();
  const directions = ['up', 'right', 'down', 'left'] as const;
  const dirLabels = { up: '⬆️ 위로', right: '➡️ 오른쪽', down: '⬇️ 아래로', left: '⬅️ 왼쪽' };
  const [step, setStep] = useState(0);
  const currentDir = directions[step % directions.length];
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        translateX.setValue(gesture.dx);
        translateY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        const { dx, dy } = gesture;
        const threshold = 50;

        let swiped: typeof directions[number] | null = null;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx > threshold) swiped = 'right';
          else if (dx < -threshold) swiped = 'left';
        } else {
          if (dy > threshold) swiped = 'down';
          else if (dy < -threshold) swiped = 'up';
        }

        // Reset position
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();

        if (swiped === directions[step % directions.length]) {
          const nextStep = step + 1;
          setStep(nextStep);
          if (nextStep >= directions.length) {
            onComplete();
          }
        }
      },
    })
  ).current;

  return (
    <View style={styles.gameArea}>
      <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer, marginBottom: 8 }}>
        스와이프: {dirLabels[currentDir]} ({step + 1}/{directions.length})
      </Text>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.swipeTarget,
          { backgroundColor: theme.colors.error, transform: [{ translateX }, { translateY }] },
        ]}
      >
        <Icon source="gesture-swipe" size={32} color="#fff" />
      </Animated.View>
    </View>
  );
}

// --- Hold Game: Hold button for 3 seconds ---
function HoldGame({ onComplete }: { onComplete: () => void }) {
  const theme = useTheme();
  const HOLD_DURATION = 3000;
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const holdStart = useRef<number>(0);
  const animInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const startHold = useCallback(() => {
    setHolding(true);
    holdStart.current = Date.now();
    animInterval.current = setInterval(() => {
      const elapsed = Date.now() - holdStart.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION);
      setProgress(pct);
      if (pct >= 1) {
        if (animInterval.current) clearInterval(animInterval.current);
        onComplete();
      }
    }, 50);
  }, [onComplete]);

  const stopHold = useCallback(() => {
    setHolding(false);
    setProgress(0);
    if (animInterval.current) {
      clearInterval(animInterval.current);
      animInterval.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (animInterval.current) clearInterval(animInterval.current);
    };
  }, []);

  return (
    <View style={styles.gameArea}>
      <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer, marginBottom: 12 }}>
        3초간 꾹 누르세요!
      </Text>
      <Pressable onPressIn={startHold} onPressOut={stopHold}>
        <View style={[styles.holdTarget, { borderColor: theme.colors.error }]}>
          <View style={[styles.holdFill, {
            backgroundColor: theme.colors.error,
            width: `${progress * 100}%` as any,
          }]} />
          <Text variant="titleMedium" style={{ color: holding ? '#fff' : theme.colors.error, fontWeight: '700', zIndex: 1 }}>
            {holding ? `${Math.floor(progress * 100)}%` : 'HOLD'}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 16,
    borderRadius: 16,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  gameArea: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  tapTarget: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeTarget: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  holdTarget: {
    width: 160,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  holdFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 24,
  },
});
