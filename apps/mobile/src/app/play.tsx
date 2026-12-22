import { generateLevel } from '@fauxweight/engine';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Board } from '../features/game/Board';
import { coachMessage } from '../features/game/coach';
import { isComplete, sanitizePlacements, usedTray, weightsOf } from '../features/game/session';
import { useGame, useHydrated } from '../features/game/store';
import { Tray } from '../features/game/Tray';
import { colors } from '../theme';

export default function Play() {
  const hydrated = useHydrated();
  const level = useGame((s) => s.level);
  const rawPlacements = useGame((s) => s.placements);
  const selected = useGame((s) => s.selected);
  const canUndo = useGame((s) => s.history.length > 0);
  const { tapTray, tapHook, undo, reset, nextLevel } = useGame.getState();

  const puzzle = useMemo(() => generateLevel(level), [level]);
  const placements = useMemo(() => sanitizePlacements(puzzle, rawPlacements), [puzzle, rawPlacements]);
  const weights = useMemo(() => weightsOf(puzzle, placements), [puzzle, placements]);
  const used = useMemo(() => usedTray(placements), [placements]);
  const solved = useMemo(() => isComplete(puzzle, placements), [puzzle, placements]);

  const coach = coachMessage({ level, puzzle, weights, selected: selected != null, solved });

  const openHooks = puzzle.givens.filter((g) => g == null).length;
  const fakes = puzzle.tray.length - openHooks;

  const [area, setArea] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (solved) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [solved]);

  if (!hydrated) {
    return (
      <SafeAreaView style={[styles.screen, styles.loading]}>
        <ActivityIndicator color={colors.ink} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.headerButton}>‹ Home</Text>
        </Pressable>
        <Text style={styles.level}>Level {level}</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={undo} disabled={!canUndo || solved} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.headerButton, (!canUndo || solved) && styles.disabled]}>Undo</Text>
          </Pressable>
          <Pressable onPress={() => reset(puzzle)} disabled={solved} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.headerButton, solved && styles.disabled]}>Reset</Text>
          </Pressable>
        </View>
      </View>

      <View
        testID="board-area"
        style={styles.boardArea}
        onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {area.width > 0 && (
          <Board
            key={level}
            puzzle={puzzle}
            weights={weights}
            width={area.width}
            maxHeight={area.height}
            onHookPress={(leaf) => {
              if (solved) return;
              Haptics.selectionAsync().catch(() => {});
              tapHook(puzzle, leaf);
            }}
          />
        )}
      </View>

      {coach != null && (
        <View style={styles.coach} testID="coach" accessibilityLiveRegion="polite">
          <Text style={styles.coachLabel}>HOW IT WORKS</Text>
          <Text style={styles.coachText}>{coach}</Text>
        </View>
      )}

      <View style={styles.bottom}>
        {solved ? (
          <View style={styles.solved}>
            <Text style={styles.solvedTitle}>Balanced</Text>
            {fakes > 0 && (
              <Text style={styles.hint}>
                You found the {fakes === 1 ? 'fake' : `${fakes} fakes`}: {puzzle.decoys.join(', ')}
              </Text>
            )}
            <Pressable
              onPress={nextLevel}
              style={({ pressed }) => [styles.next, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.nextLabel}>Next level</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={styles.hint}>
              {selected == null ? 'Pick a weight, then tap a hook.' : 'Now tap a hook.'}
              {fakes > 0 ? `  ${fakes} ${fakes === 1 ? 'weight is' : 'weights are'} fake.` : ''}
            </Text>
            <Tray
              tray={puzzle.tray}
              used={used}
              selected={selected}
              disabled={solved}
              onPress={(i) => {
                Haptics.selectionAsync().catch(() => {});
                tapTray(puzzle, i);
              }}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  loading: { alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerActions: { flexDirection: 'row', gap: 18 },
  headerButton: { fontSize: 16, color: colors.ink, fontWeight: '600' },
  disabled: { opacity: 0.3 },
  level: { fontSize: 17, fontWeight: '700', color: colors.ink },
  boardArea: { flex: 1, paddingHorizontal: 8 },
  bottom: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8, gap: 14, minHeight: 150 },
  coach: {
    marginHorizontal: 20,
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.cardBorder,
    gap: 3,
  },
  coachLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: colors.wood },
  coachText: { fontSize: 15, lineHeight: 21, color: colors.ink },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 14 },
  solved: { alignItems: 'center', gap: 10 },
  solvedTitle: { fontSize: 26, fontWeight: '800', color: colors.balanced },
  next: { backgroundColor: colors.ink, paddingVertical: 14, paddingHorizontal: 36, borderRadius: 26 },
  pressed: { opacity: 0.8 },
  nextLabel: { color: colors.white, fontSize: 17, fontWeight: '700' },
});
