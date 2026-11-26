
import { initializeDatabase } from '@/database/database';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';


export default function RootLayout() {
    useEffect(() => {
  initializeDatabase();
}, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="explore" />
      </Stack>
    </GestureHandlerRootView>
  );
}
