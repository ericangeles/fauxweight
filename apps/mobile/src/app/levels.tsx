/**
 * Levels: every level reached, as a grid of tiles. Finished levels can be
 * replayed from an empty board; the furthest level is marked "Next". Levels
 * not reached yet are not shown, so nothing is spoiled.
 */

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { haptic } from '../features/game/haptics';
import { useGame, useHydrated } from '../features/game/store';
import { colors } from '../theme';

const COLUMNS = 5;
const ROW_HEIGHT = 84;
/** Development only: how many unreached levels the "show more" switch adds. */
const DEV_EXTRA_LEVELS = 100;

/** Row to open at: two rows above the furthest level, so it shows with context. */
export function levelsInitialRow(highest: number): number {
  return Math.max(0, Math.floor((highest - 1) / COLUMNS) - 2);
}

export default function Levels() {
  const hydrated = useHydrated();
  const highest = useGame((s) => s.highest);
  const playing = useGame((s) => s.level);
  const [showLocked, setShowLocked] = useState(false);

  const count = highest + (__DEV__ && showLocked ? DEV_EXTRA_LEVELS : 0);
  const levels = useMemo(() => Array.from({ length: count }, (_, i) => i + 1), [count]);

  const open = (level: number) => {
    haptic('pick');
    const game = useGame.getState();
    if (level > game.highest) game.devPlayLevel(level);
    else game.playLevel(level);
    router.push('/play');
  };

  if (!hydrated) return <SafeAreaView style={styles.screen} />;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back}>‹ Home</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          Levels
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      <Text style={styles.subtitle}>
        {highest === 1 ? 'Finish a level to replay it here.' : `${highest - 1} finished. Tap one to play it again.`}
      </Text>

      <FlatList
        data={levels}
        keyExtractor={(n) => String(n)}
        numColumns={COLUMNS}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        // With numColumns, FlatList's indexes count rows, not tiles.
        getItemLayout={(_, row) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * row, index: row })}
        initialScrollIndex={levelsInitialRow(highest)}
        renderItem={({ item }) => (
          <LevelTile level={item} highest={highest} playing={item === playing} onPress={() => open(item)} />
        )}
      />

      {__DEV__ && (
        <View style={styles.dev}>
          <Text style={styles.devLabel}>DEV: show the next {DEV_EXTRA_LEVELS} levels</Text>
          <Switch value={showLocked} onValueChange={setShowLocked} accessibilityLabel="Show levels not reached" />
        </View>
      )}
    </SafeAreaView>
  );
}

function LevelTile({
  level,
  highest,
  playing,
  onPress,
}: {
  level: number;
  highest: number;
  playing: boolean;
  onPress: () => void;
}) {
  const finished = level < highest;
  const next = level === highest;
  const locked = level > highest; // only in development
  const status = finished ? 'finished' : next ? 'next' : 'not reached';
  return (
    <Pressable
      onPress={onPress}
      testID={`level-${level}`}
      accessibilityRole="button"
      accessibilityLabel={`Level ${level}, ${status}${playing ? ', in progress' : ''}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={[styles.disc, finished && styles.discFinished, next && styles.discNext, locked && styles.discLocked]}>
        <Text style={[styles.number, finished && styles.numberFinished, locked && styles.numberLocked]}>{level}</Text>
        {finished && (
          <View style={styles.check}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        )}
      </View>
      <Text style={styles.caption}>{next ? 'Next' : playing ? 'Playing' : ' '}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  back: { fontSize: 16, fontWeight: '600', color: colors.ink, width: 64 },
  headerSpacer: { width: 64 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  subtitle: { textAlign: 'center', fontSize: 14, color: colors.muted, marginBottom: 8 },
  grid: { paddingHorizontal: 16, paddingBottom: 24 },
  row: { justifyContent: 'space-between' },
  tile: { width: 64, height: ROW_HEIGHT, alignItems: 'center', paddingTop: 8 },
  pressed: { opacity: 0.7 },
  disc: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  discFinished: { backgroundColor: colors.placed, borderColor: colors.placed },
  discNext: { borderColor: colors.ink, borderWidth: 3 },
  discLocked: { opacity: 0.45, borderStyle: 'dashed' },
  number: { fontSize: 18, fontWeight: '800', color: colors.ink },
  numberFinished: { color: colors.white },
  numberLocked: { color: colors.muted },
  check: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.balanced,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.paper,
  },
  checkMark: { color: colors.white, fontSize: 10, fontWeight: '900' },
  caption: { marginTop: 4, fontSize: 12, fontWeight: '700', color: colors.ink },
  dev: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.cardBorder,
  },
  devLabel: { fontSize: 12, fontWeight: '700', color: colors.unbalanced },
});
