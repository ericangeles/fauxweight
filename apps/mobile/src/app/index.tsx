import { router } from 'expo-router';
import { useState, type ComponentType } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGame, useHydrated } from '../features/game/store';
import { MobileArt } from '../features/home/MobileArt';
import { SHOWCASE_FAKE } from '../features/home/showcase';
import { colors } from '../theme';

// Loaded only in development. Production builds replace __DEV__ with false and
// drop this require, so the shortcut's code never ships.
const DevLevelJump: ComponentType | null = __DEV__
  ? require('../features/home/DevLevelJump').DevLevelJump
  : null;

/**
 * Home: the name, one line of rules, and one picture that shows the whole
 * game. The tutorial in levels 1-3 and 8 teaches the details.
 */
export default function Home() {
  const hydrated = useHydrated();
  const level = useGame((s) => s.level);
  const highest = useGame((s) => s.highest);
  const [art, setArt] = useState({ width: 0, height: 0 });

  const confirmStartOver = () =>
    Alert.alert('Start over from level 1?', 'Your furthest level is kept. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start over', style: 'destructive', onPress: () => useGame.getState().startOver() },
    ]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>A BALANCE PUZZLE</Text>
        <Text style={styles.title} accessibilityRole="header">
          <Text style={styles.titleFaux}>Faux</Text>weight
        </Text>
        <Text style={styles.tagline}>Balance every bar. Spot the fakes.</Text>
      </View>

      {/* The picture and its leftover weight are one group, centred in the free space. */}
      <View
        style={styles.art}
        onLayout={(e) => setArt({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {art.width > 0 && <MobileArt width={art.width} maxHeight={art.height - LEFTOVER_HEIGHT} />}

        {/* The weight that fits nowhere: the game's twist, shown rather than told. */}
        <View style={styles.leftover} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.fake}>
            <Text style={styles.fakeLabel}>{SHOWCASE_FAKE}</Text>
          </View>
          <Text style={styles.leftoverText}>fits nowhere</Text>
        </View>
      </View>

      <View style={styles.footer}>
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
        <Text style={styles.best}>{highest > 1 ? `Furthest: level ${highest}` : ' '}</Text>
        {hydrated && level > 1 && (
          <Pressable onPress={confirmStartOver} hitSlop={10} accessibilityRole="button">
            <Text style={styles.startOver}>Start over</Text>
          </Pressable>
        )}
        {DevLevelJump != null && hydrated && <DevLevelJump />}
      </View>
    </SafeAreaView>
  );
}

/** Height of the leftover weight row, including its gap above. */
const LEFTOVER_HEIGHT = 64;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { alignItems: 'center', paddingTop: 28, gap: 4 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 2.5, color: colors.wood },
  title: { fontSize: 48, fontWeight: '800', letterSpacing: -1.5, color: colors.ink },
  titleFaux: { color: colors.placed },
  tagline: { fontSize: 16, color: colors.muted },
  art: { flex: 1, marginHorizontal: 16, marginTop: 8, minHeight: 200, justifyContent: 'center' },
  leftover: {
    height: LEFTOVER_HEIGHT,
    paddingTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fake: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.placed,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  fakeLabel: { fontSize: 18, fontWeight: '800', color: colors.placed },
  leftoverText: { fontSize: 15, fontStyle: 'italic', color: colors.muted },
  footer: { alignItems: 'center', gap: 10, paddingTop: 12, paddingBottom: 16 },
  play: {
    backgroundColor: colors.ink,
    paddingVertical: 16,
    paddingHorizontal: 44,
    borderRadius: 28,
    minWidth: 220,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  playLabel: { color: colors.white, fontSize: 18, fontWeight: '700' },
  best: { color: colors.muted, fontSize: 14 },
  startOver: { color: colors.muted, fontSize: 14, textDecorationLine: 'underline' },
});
