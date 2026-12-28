import { generateLevel } from '@fauxweight/engine';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Board } from '../features/game/Board';
import { coachMessage } from '../features/game/coach';
import { haptic } from '../features/game/haptics';
import { isComplete, sanitizePlacements, usedTray, weightsOf } from '../features/game/session';
import { isPreview, isReplay, useGame, useHydrated } from '../features/game/store';
import { Tray } from '../features/game/Tray';
import { colors } from '../theme';

export default function Play() {
  const hydrated = useHydrated();
  const level = useGame((s) => s.level);
  const rawPlacements = useGame((s) => s.placements);
  const selected = useGame((s) => s.selected);
  const canUndo = useGame((s) => s.history.length > 0);
  const highest = useGame((s) => s.highest);
  const replay = isReplay({ level, highest });
  const preview = isPreview({ level, highest });
  /** Away from the furthest level: a replay, or a development preview. */
  const away = replay || preview;
  const { tapTray, tapHook, undo, reset, nextLevel, playLevel } = useGame.getState();

  const puzzle = useMemo(() => generateLevel(level), [level]);
  const placements = useMemo(() => sanitizePlacements(puzzle, rawPlacements), [puzzle, rawPlacements]);
  const weights = useMemo(() => weightsOf(puzzle, placements), [puzzle, placements]);
  const used = useMemo(() => usedTray(placements), [placements]);
  const solved = useMemo(() => isComplete(puzzle, placements), [puzzle, placements]);

  const coach = coachMessage({ level, puzzle, weights, selected: selected != null, solved });

  const openHooks = puzzle.givens.filter((g) => g == null).length;
  const fakes = puzzle.tray.length - openHooks;

  const [area, setArea] = useState({ width: 0, height: 0 });

  const full = weights.every((w) => w != null);
  // Only react to changes the player makes, not to a board restored on launch.
  const wasFull = useRef(full);
  useEffect(() => {
    if (full && !wasFull.current) haptic(solved ? 'solved' : 'wrong');
    wasFull.current = full;
  }, [full, solved]);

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
        <View style={styles.titleBlock}>
          <Text style={styles.level}>Level {level}</Text>
          {replay && <Text style={styles.replayTag}>REPLAY</Text>}
          {preview && <Text style={styles.previewTag}>DEV PREVIEW</Text>}
        </View>
        {/* Balances the Back button so the title stays centred. */}
        <View style={styles.headerSpacer} />
      </View>

      {/* Reading happens at the top; tapping happens at the bottom, near the thumb. */}
      {coach != null && (
        <View style={styles.coach} testID="coach" accessibilityLiveRegion="polite">
          <Text style={styles.coachLabel}>HOW IT WORKS</Text>
          <Text style={styles.coachText}>{coach}</Text>
        </View>
      )}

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
            height={area.height}
            onHookPress={(leaf) => {
              if (solved) return;
              if (puzzle.givens[leaf] != null) return;
              if (selected != null) haptic('place');
              else if (weights[leaf] != null) haptic('remove');
              tapHook(puzzle, leaf);
            }}
          />
        )}
      </View>

      <View style={styles.bottom}>
        {solved ? (
          <View style={styles.solved}>
            <Text style={styles.solvedTitle}>Balanced</Text>
            {fakes > 0 && (
              <Text style={styles.hint}>
                You found the {fakes === 1 ? 'fake' : `${fakes} fakes`}: {puzzle.decoys.join(', ')}
              </Text>
            )}
            {away ? (
              <View style={styles.solvedActions}>
                <Pressable
                  onPress={() => router.back()}
                  style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryLabel}>Back to levels</Text>
                </Pressable>
                <Pressable
                  onPress={() => playLevel(highest)}
                  style={({ pressed }) => [styles.next, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.nextLabel}>Continue · Level {highest}</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={nextLevel}
                style={({ pressed }) => [styles.next, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.nextLabel}>Next level</Text>
              </Pressable>
            )}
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
                haptic('pick');
                tapTray(puzzle, i);
              }}
            />
            <View style={styles.actions}>
              <Pressable
                onPress={undo}
                disabled={!canUndo}
                accessibilityRole="button"
                style={({ pressed }) => [styles.action, pressed && styles.pressed, !canUndo && styles.disabled]}
              >
                <Text style={styles.actionLabel}>Undo</Text>
              </Pressable>
              <Pressable
                onPress={() => reset(puzzle)}
                disabled={used.size === 0}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.action,
                  pressed && styles.pressed,
                  used.size === 0 && styles.disabled,
                ]}
              >
                <Text style={styles.actionLabel}>Reset</Text>
              </Pressable>
            </View>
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
  headerSpacer: { width: 64 },
  headerButton: { fontSize: 16, color: colors.ink, fontWeight: '600', width: 64 },
  disabled: { opacity: 0.3 },
  level: { fontSize: 17, fontWeight: '700', color: colors.ink },
  titleBlock: { alignItems: 'center' },
  replayTag: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: colors.wood },
  previewTag: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: colors.unbalanced },
  solvedActions: { flexDirection: 'row', gap: 10 },
  secondary: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 26,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.cardBorder,
  },
  secondaryLabel: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  boardArea: { flex: 1, paddingHorizontal: 8 },
  bottom: { paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4, gap: 12, minHeight: 150 },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  action: {
    minWidth: 120,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.cardBorder,
  },
  actionLabel: { fontSize: 16, fontWeight: '600', color: colors.ink },
  coach: {
    marginHorizontal: 20,
    marginBottom: 4,
    marginTop: 4,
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
