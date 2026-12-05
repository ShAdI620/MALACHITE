import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import Sidebar from '@/components/layout/sidebar';
import { Colors } from '@/theme/colors';

export default function TabLayout() {
  const colors = Colors.light;
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const openSidebar = () => setSidebarVisible(true);

  const openGesture = Gesture.Pan()
    .hitSlop({ left: 0, width: 150 }) // новая строка: только левые 90 px
    .activeOffsetX(10)
    .failOffsetY([-20, 20])
    .onEnd((event) => {
      if (event.translationX > 45) {
        runOnJS(openSidebar)();
      }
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
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
      />
    </GestureHandlerRootView>
  );
}