import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';

interface TrayProps {
  readonly tray: readonly number[];
  readonly used: ReadonlySet<number>;
  readonly selected: number | null;
  readonly disabled: boolean;
  readonly onPress: (trayIndex: number) => void;
}

export function Tray({ tray, used, selected, disabled, onPress }: TrayProps) {
  return (
    <View style={styles.row} accessibilityRole="list">
      {tray.map((weight, i) => {
        const isUsed = used.has(i);
        const isSelected = selected === i;
        return (
          <Pressable
            key={i}
            testID="tray-chip"
            onPress={() => onPress(i)}
            disabled={disabled || isUsed}
            accessibilityRole="button"
            accessibilityLabel={`Weight ${weight}${isUsed ? ', on a hook' : ''}`}
            accessibilityState={{ selected: isSelected, disabled: disabled || isUsed }}
            style={({ pressed }) => [
              styles.chip,
              isUsed && styles.used,
              isSelected && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, isSelected && styles.selectedLabel]}>{weight}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  chip: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.placed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  used: { opacity: 0.2 },
  selected: { backgroundColor: colors.selected, transform: [{ translateY: -6 }] },
  pressed: { opacity: 0.7 },
  label: { color: colors.white, fontSize: 18, fontWeight: '700' },
  selectedLabel: { color: colors.white },
});
