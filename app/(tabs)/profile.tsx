import { openAddressOnExplorer } from '@/src/services/blockchain/contracts';
import { exportPrivateKey, getWalletBalance } from '@/src/services/blockchain/walletService';
import { signOut } from '@/src/services/firebase/auth';
import { useAuthStore } from '@/src/stores/authStore';
import { useWalletStore } from '@/src/stores/walletStore';
import { SEPOLIA_FAUCETS } from '@/src/utils/constants';
import { formatHours, truncateAddress } from '@/src/utils/formatters';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Chip, Divider, Icon, List, Surface, Text, useTheme } from 'react-native-paper';

export default function ProfileScreen() {
  const theme = useTheme();
  const { user } = useAuthStore();
  const { isConnected, address } = useWalletStore();
  const [balance, setBalance] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) {
      getWalletBalance().then(setBalance).catch(() => setBalance('0'));
    }
  }, [isConnected]);

  const handleExportKey = useCallback(async () => {
    if (!user?.uid) return;
    Alert.alert(
      '개인키 내보내기',
      '개인키는 절대 다른 사람과 공유하지 마세요. 이 지갑의 모든 자산에 접근할 수 있습니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '확인',
          style: 'destructive',
          onPress: async () => {
            const pk = await exportPrivateKey(user.uid);
            if (pk) {
              Alert.alert('개인키', pk, [{ text: '확인' }]);
            }
          },
        },
      ]
    );
  }, [user?.uid]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Profile Header */}
      <Surface style={[styles.profileHeader, { backgroundColor: theme.colors.surface }]} elevation={1}>
        <Avatar.Icon
          size={72}
          icon="account"
          style={{ backgroundColor: theme.colors.primaryContainer }}
          color={theme.colors.primary}
        />
        <Text variant="titleLarge" style={{ fontWeight: '700', marginTop: 12 }}>
          {user?.displayName ?? '게스트'}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {user?.email ?? '로그인이 필요합니다'}
        </Text>
        {user && (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
            총 {formatHours(user.totalStudySeconds ?? 0)}시간 학습
          </Text>
        )}
      </Surface>

      {/* Wallet Section */}
      <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
        블록체인 지갑
      </Text>
      <Card style={styles.card}>
        <Card.Content>
          {isConnected && address ? (
            <View>
              <Chip icon="check-circle" style={{ alignSelf: 'flex-start', marginBottom: 12 }} textStyle={{ color: theme.colors.primary }}>
                자동 생성됨 (Account Abstraction)
              </Chip>
              <View style={styles.walletRow}>
                <Icon source="wallet" size={20} color={theme.colors.secondary} />
                <Text variant="bodyMedium" style={{ marginLeft: 8, fontFamily: 'SpaceMono' }}>
                  {truncateAddress(address, 6)}
                </Text>
              </View>
              <View style={[styles.walletRow, { marginTop: 8 }]}>
                <Icon source="ethereum" size={20} color={theme.colors.onSurfaceVariant} />
                <Text variant="bodySmall" style={{ marginLeft: 8, color: theme.colors.onSurfaceVariant }}>
                  Sepolia 테스트넷 · {balance !== null ? `${balance} ETH` : '...'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Button mode="outlined" compact icon="open-in-new" onPress={() => openAddressOnExplorer(address)}>
                  Etherscan
                </Button>
                <Button mode="outlined" compact icon="key-variant" onPress={handleExportKey}>
                  개인키
                </Button>
              </View>
            </View>
          ) : (
            <View style={styles.walletEmpty}>
              <Icon source="wallet-outline" size={40} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8, textAlign: 'center' }}>
                Google 로그인 시 지갑이 자동으로 생성됩니다
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Settings */}
      <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
        설정
      </Text>
      <Card style={styles.card}>
        <List.Item
          title="알림 설정"
          left={(props) => <List.Icon {...props} icon="bell-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <Divider />
        <List.Item
          title="위치 권한"
          left={(props) => <List.Icon {...props} icon="crosshairs-gps" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <Divider />
        <List.Item
          title="개인정보 처리방침"
          left={(props) => <List.Icon {...props} icon="shield-account-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <Divider />
        <List.Item
          title="Sepolia 테스트넷 가이드"
          description="테스트용 ETH를 받으세요"
          left={(props) => <List.Icon {...props} icon="information-outline" />}
          right={(props) => <List.Icon {...props} icon="open-in-new" />}
          onPress={() => Linking.openURL(SEPOLIA_FAUCETS[0].url)}
        />
      </Card>

      {/* Auth */}
      <View style={styles.authSection}>
        {user ? (
          <Button mode="text" textColor={theme.colors.error} icon="logout" onPress={signOut}>
            로그아웃
          </Button>
        ) : (
          <Button mode="contained" icon="login">
            로그인
          </Button>
        )}
      </View>

      <Text variant="bodySmall" style={styles.version}>
        StudyProof v1.0.0 · Sepolia Testnet
      </Text>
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
  profileHeader: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 8,
  },
  card: {
    borderRadius: 12,
    marginBottom: 24,
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletEmpty: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  authSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  version: {
    textAlign: 'center',
    opacity: 0.5,
    marginBottom: 16,
  },
});
