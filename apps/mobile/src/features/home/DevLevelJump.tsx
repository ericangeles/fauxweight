/**
 * Development-only shortcut: jump to any level already reached, from 1 to the
 * furthest level. Loaded only when __DEV__ is true, so it never ships.
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useGame } from '../game/store';
import { colors } from '../../theme';

export function DevLevelJump() {
  const [text, setText] = useState('');
  const highest = useGame((s) => s.highest);
  const level = Number(text);
  const valid = text !== '' && Number.isInteger(level) && level >= 1 && level <= highest;

  const go = () => {
    if (!valid) return;
    useGame.getState().goToLevel(level);
    setText('');
    router.push('/play');
  };

  return (
    <View style={styles.row} testID="dev-level-jump">
      <Text style={styles.label}>DEV</Text>
      <TextInput
        value={text}
        onChangeText={(t) => setText(t.replace(/[^0-9]/g, ''))}
        onSubmitEditing={go}
        placeholder={`1–${highest}`}
        placeholderTextColor={colors.muted}
        keyboardType="number-pad"
        returnKeyType="go"
        maxLength={String(highest).length}
        style={styles.input}
        accessibilityLabel="Jump to level"
        accessibilityHint={`Levels 1 to ${highest}`}
      />
      <Pressable
        onPress={go}
        disabled={!valid}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, !valid && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.buttonLabel}>Go</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: colors.unbalanced },
  input: {
    width: 90,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    color: colors.ink,
    fontSize: 15,
  },
  button: { height: 36, paddingHorizontal: 14, borderRadius: 8, justifyContent: 'center', backgroundColor: colors.ink },
  buttonLabel: { color: colors.white, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.3 },
  pressed: { opacity: 0.8 },
});
