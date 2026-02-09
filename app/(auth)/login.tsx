import { signInAsGuest } from '@/src/services/firebase/auth';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const theme = useTheme();
  const [isLoading, setIsLoading] = useState(false);

  async function handleGuestLogin() {
    setIsLoading(true);
    try {
      await signInAsGuest();
      // Navigation is handled by useProtectedRoute in root layout
    } catch (error) {
      console.error('[Login] Guest login failed:', error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        {/* Logo */}
        <View style={[styles.logoCircle, { backgroundColor: theme.colors.primaryContainer }]}>
          <Icon source="book-clock" size={56} color={theme.colors.primary} />
        </View>
        <Text variant="headlineMedium" style={[styles.appName, { color: theme.colors.onBackground }]}>
          StudyProof
        </Text>
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
          학습의 과정을 블록체인으로 증명하세요
        </Text>
      </View>

      <View style={styles.actions}>
        {/* Google Sign In - placeholder */}
        <Button
          mode="contained"
          icon="google"
          onPress={() => {}}
          style={styles.authButton}
          contentStyle={styles.authButtonContent}
          disabled
        >
          Google로 로그인
        </Button>

        {/* Apple Sign In - placeholder */}
        <Button
          mode="contained-tonal"
          icon="apple"
          onPress={() => {}}
          style={styles.authButton}
          contentStyle={styles.authButtonContent}
          disabled
        >
          Apple로 로그인
        </Button>

        {/* Guest mode for MVP */}
        <Button
          mode="text"
          onPress={handleGuestLogin}
          style={{ marginTop: 8 }}
          disabled={isLoading}
        >
          {isLoading ? '로그인 중...' : '게스트로 둘러보기'}
        </Button>

        {isLoading && <ActivityIndicator style={{ marginTop: 8 }} />}

        <Text variant="bodySmall" style={styles.disclaimer}>
          로그인하면 학습 기록이 클라우드에 안전하게 저장됩니다.{'\n'}
          Google/Apple 로그인은 Firebase 설정 후 활성화됩니다.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  appName: {
    fontWeight: '800',
    marginBottom: 8,
  },
  actions: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  authButton: {
    borderRadius: 28,
  },
  authButtonContent: {
    height: 52,
  },
  disclaimer: {
    textAlign: 'center',
    opacity: 0.5,
    marginTop: 16,
  },
});
