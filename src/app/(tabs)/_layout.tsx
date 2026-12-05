import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import {
  runOnJS,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import Sidebar, {
  ANIMATION_DURATION,
  PANEL_WIDTH,
} from '@/components/layout/sidebar';
import { Colors } from '@/theme/colors';

export default function TabLayout() {
  const colors = Colors.light;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const translateX = useSharedValue(-PANEL_WIDTH);

  const openSidebar = () => {
    translateX.value = withTiming(0, { duration: ANIMATION_DURATION });
    setSidebarOpen(true);
  };

  const openGesture = Gesture.Pan()
    .hitSlop({ left: 0, width: 90 })
    .activeOffsetX(10)
    .failOffsetY([-20, 20])
    .onUpdate((event) => {
      // панель идёт за пальцем
      translateX.value = Math.min(
        0,
        Math.max(-PANEL_WIDTH, -PANEL_WIDTH + event.translationX)
      );
    })
    .onEnd((event) => {
      const shouldOpen =
        event.velocityX > 600
          ? true
          : event.velocityX < -600
          ? false
          : translateX.value > -PANEL_WIDTH / 2;

      translateX.value = withTiming(shouldOpen ? 0 : -PANEL_WIDTH, {
        duration: ANIMATION_DURATION,
      });
      runOnJS(setSidebarOpen)(shouldOpen);
    });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={openGesture}>
        <View style={{ flex: 1 }} collapsable={false}>
          <Tabs
            screenOptions={{
              headerShown: true,
              headerTitle: 'MALACHITE',
              headerTitleStyle: {
                color: colors.primary,
                fontWeight: '700',
                letterSpacing: 2,
              },
              headerStyle: {
                backgroundColor: colors.background,
              },
              headerShadowVisible: false,
              headerLeft: () => (
                <Pressable
                  onPress={openSidebar}
                  style={{ marginRight: 18 }}
                  hitSlop={10}
                >
                  <Ionicons name="menu-outline" size={27} color={colors.primary} />
                </Pressable>
              ),
              tabBarActiveTintColor: colors.primary,
              tabBarInactiveTintColor: colors.textSecondary,
              tabBarStyle: {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                height: 65,
                paddingTop: 8,
                paddingBottom: 8,
              },
              tabBarLabelStyle: {
                fontSize: 11,
              },
            }}
          >
            <Tabs.Screen name="index" options={{ title: 'Главная', tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={typeof color === 'string' ? color : '#808080'} /> }} />
            <Tabs.Screen name="notes" options={{ title: 'Заметки', tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" size={size} color={typeof color === 'string' ? color : '#808080'} /> }} />
            <Tabs.Screen name="tasks" options={{ title: 'Задачи', tabBarIcon: ({ color, size }) => <Ionicons name="checkbox-outline" size={size} color={typeof color === 'string' ? color : '#808080'} /> }} />
          </Tabs>
        </View>
      </GestureDetector>

      <Sidebar
        translateX={translateX}
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
      />
    </GestureHandlerRootView>
  );
}