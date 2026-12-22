/**
 * Haptic feedback for game moments, in one place.
 *
 * iOS uses impact and notification feedback. The earlier "selection" feedback
 * was the faintest iOS offers and easy to miss. Android uses the system
 * haptics engine (`performAndroidHapticsAsync`) instead of the older
 * vibrator API, as Expo recommends; it feels like native Android feedback and
 * follows the phone's "touch feedback" setting.
 *
 * Phones can still silence haptics: on iPhone, Low Power Mode or System
 * Haptics turned off in Settings; on Android, vibration or touch feedback
 * turned off.
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type Cue = 'pick' | 'place' | 'remove' | 'wrong' | 'solved';

export type HapticCall =
  | { readonly kind: 'impact'; readonly style: Haptics.ImpactFeedbackStyle }
  | { readonly kind: 'notification'; readonly type: Haptics.NotificationFeedbackType }
  | { readonly kind: 'android'; readonly type: Haptics.AndroidHaptics };

/** Which native effect each moment uses, per platform. */
export function hapticFor(cue: Cue, os: string): HapticCall {
  if (os === 'android') {
    const type = {
      pick: Haptics.AndroidHaptics.Clock_Tick,
      place: Haptics.AndroidHaptics.Context_Click,
      remove: Haptics.AndroidHaptics.Virtual_Key_Release,
      wrong: Haptics.AndroidHaptics.Reject,
      solved: Haptics.AndroidHaptics.Confirm,
    }[cue];
    return { kind: 'android', type };
  }
  switch (cue) {
    case 'pick':
      return { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Light };
    case 'place':
      return { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Medium };
    case 'remove':
      return { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Soft };
    case 'wrong':
      return { kind: 'notification', type: Haptics.NotificationFeedbackType.Warning };
    case 'solved':
      return { kind: 'notification', type: Haptics.NotificationFeedbackType.Success };
  }
}

/** Fire and forget. Failures never interrupt play, but are reported in development. */
export function haptic(cue: Cue): void {
  const call = hapticFor(cue, Platform.OS);
  const run =
    call.kind === 'impact'
      ? Haptics.impactAsync(call.style)
      : call.kind === 'notification'
        ? Haptics.notificationAsync(call.type)
        : Haptics.performAndroidHapticsAsync(call.type);
  run.catch((error: unknown) => {
    if (__DEV__) console.warn(`Haptic "${cue}" failed`, error);
  });
}
