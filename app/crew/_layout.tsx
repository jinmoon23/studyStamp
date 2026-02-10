import { Stack } from 'expo-router';
import { useTheme } from 'react-native-paper';

export default function CrewLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 18,
        },
      }}
    >
      <Stack.Screen
        name="room/[roomId]"
        options={{
          headerTitle: 'Study Room',
          headerBackTitle: '나가기',
        }}
      />
      <Stack.Screen
        name="voting/[roomId]"
        options={{
          headerTitle: '긴급 회의',
          presentation: 'modal',
          headerBackTitle: '돌아가기',
        }}
      />
    </Stack>
  );
}
