import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGame, useHydrated } from '../features/game/store';
import { colors } from '../theme';

export default function Home() {
  const hydrated = useHydrated();
  const level = useGame((s) => s.level);
  const highest = useGame((s) => s.highest);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center}>
        <Text style={styles.title}>Fauxweight</Text>
        <Text style={styles.tagline}>Balance the mobile. Spot the fakes.</Text>

        <View style={styles.rules}>
          <Text style={styles.rule}>Every bar balances when weight × arm length is equal on both sides.</Text>
          <Text style={styles.rule}>Some weights in the tray are fake and belong on no hook.</Text>
        </View>

        {hydrated ? (
          <Pressable
            onPress={() => router.push('/play')}
            style={({ pressed }) => [styles.play, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.playLabel}>{level === 1 ? 'Start' : `Continue · Level ${level}`}</Text>
          </Pressable>
        ) : (
          <ActivityIndicator color={colors.ink} />
        )}
        {highest > 1 && <Text style={styles.best}>Furthest: level {highest}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  title: { fontSize: 44, fontWeight: '800', color: colors.ink, letterSpacing: -1 },
  tagline: { fontSize: 17, color: colors.muted },
  rules: { gap: 8, marginVertical: 24, maxWidth: 320 },
  rule: { fontSize: 15, color: colors.ink, textAlign: 'center', lineHeight: 21 },
  play: { backgroundColor: colors.ink, paddingVertical: 16, paddingHorizontal: 40, borderRadius: 28 },
  pressed: { opacity: 0.8 },
  playLabel: { color: colors.white, fontSize: 18, fontWeight: '700' },
  best: { color: colors.muted, fontSize: 14 },
});
