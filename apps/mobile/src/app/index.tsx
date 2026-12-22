import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGame, useHydrated } from '../features/game/store';
import { MobileArt } from '../features/home/MobileArt';
import { colors } from '../theme';

export default function Home() {
  const hydrated = useHydrated();
  const level = useGame((s) => s.level);
  const highest = useGame((s) => s.highest);
  const [art, setArt] = useState({ width: 0, height: 0 });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>A BALANCE PUZZLE</Text>
        <Text style={styles.title} accessibilityRole="header">
          <Text style={styles.titleFaux}>Faux</Text>weight
        </Text>
        <Text style={styles.tagline}>Balance the mobile. Spot the fakes.</Text>
      </View>

      <View
        style={styles.art}
        onLayout={(e) => setArt({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {art.width > 0 && <MobileArt width={art.width} height={art.height} />}
      </View>

      <View style={styles.rules}>
        <RuleCard icon={<BalanceIcon />} title="Balance every bar">
          Every bar balances when weight × arm length is equal on both sides.
        </RuleCard>
        <RuleCard icon={<FakeIcon />} title="Spot the fakes">
          Some weights in the tray are fake and belong on no hook.
        </RuleCard>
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
      </View>
    </SafeAreaView>
  );
}

function RuleCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardIcon}>{icon}</View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardBody}>{children}</Text>
      </View>
    </View>
  );
}

/** A tiny balanced bar: a heavy weight on the short arm, a light one on the long arm. */
function BalanceIcon() {
  return (
    <View style={icon.box}>
      <View style={icon.string} />
      <View style={icon.bar} />
      <View style={[icon.dropLeft, icon.drop]} />
      <View style={[icon.dropRight, icon.drop]} />
      <View style={[icon.weight, icon.heavy]} />
      <View style={[icon.weight, icon.light]} />
    </View>
  );
}

/** A weight chip with a question mark: the fake. */
function FakeIcon() {
  return (
    <View style={icon.fake}>
      <Text style={icon.fakeLabel}>?</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { alignItems: 'center', paddingTop: 28, gap: 4 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 2.5, color: colors.wood },
  title: { fontSize: 48, fontWeight: '800', letterSpacing: -1.5, color: colors.ink },
  titleFaux: { color: colors.placed },
  tagline: { fontSize: 16, color: colors.muted },
  art: { flex: 1, marginHorizontal: 16, marginVertical: 8, minHeight: 160 },
  rules: { paddingHorizontal: 20, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.cardBorder,
  },
  cardIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  cardBody: { fontSize: 14, lineHeight: 19, color: colors.muted },
  footer: { alignItems: 'center', gap: 10, paddingTop: 20, paddingBottom: 16 },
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
});

// Icon geometry: bar 36 wide, pivot at 12 from the left (arms 1 : 2).
const icon = StyleSheet.create({
  box: { width: 44, height: 40 },
  string: { position: 'absolute', left: 15, top: 0, width: 1.5, height: 8, backgroundColor: colors.string },
  bar: {
    position: 'absolute',
    left: 4,
    top: 8,
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.balanced,
  },
  drop: { position: 'absolute', top: 12, width: 1.5, backgroundColor: colors.string },
  dropLeft: { left: 5, height: 9 },
  dropRight: { left: 38, height: 13 },
  weight: { position: 'absolute', borderRadius: 999, backgroundColor: colors.placed },
  heavy: { left: 0, top: 20, width: 12, height: 12 },
  light: { left: 34, top: 24, width: 9, height: 9 },
  fake: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.placed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fakeLabel: { fontSize: 17, fontWeight: '800', color: colors.placed },
});
