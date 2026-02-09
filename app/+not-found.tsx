import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';

export default function NotFoundScreen() {
  const theme = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: '404' }} />
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Icon source="alert-circle-outline" size={48} color={theme.colors.onSurfaceVariant} />
        <Text variant="titleLarge" style={{ fontWeight: '700', marginTop: 16 }}>
          페이지를 찾을 수 없습니다
        </Text>
        <Link href="/" asChild>
          <Button mode="contained" style={{ marginTop: 24 }}>
            홈으로 돌아가기
          </Button>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
});
