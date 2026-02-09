import { StatusBar } from 'expo-status-bar';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Divider, Icon, Text, useTheme } from 'react-native-paper';

export default function SessionDetailModal() {
  const theme = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Icon source="notebook-check" size={32} color={theme.colors.primary} />
        <Text variant="titleLarge" style={{ fontWeight: '700', marginTop: 8 }}>
          세션 상세
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          세션 상세 정보는 Phase 4 이후에 구현됩니다
        </Text>
      </View>

      <Divider style={{ marginVertical: 16 }} />

      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
        여기에 세션 데이터, GPS 검증 결과,{'\n'}온체인 기록 정보가 표시됩니다.
      </Text>

      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingTop: 16,
  },
});
