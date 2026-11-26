
import { Colors } from '@/theme/colors';
import { StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const colors = Colors.light;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.primary }]}>
        MALACHITE
      </Text>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Твоё пространство для мыслей
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 4,
  },
  subtitle: {
    marginTop: 12,
    fontSize: 15,
  },
});
