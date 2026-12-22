import * as Haptics from 'expo-haptics';
import { haptic, hapticFor, type Cue } from '../src/features/game/haptics';

const cues: Cue[] = ['pick', 'place', 'remove', 'wrong', 'solved'];

describe('haptics', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses impact and notification feedback on iOS, never the faint selection tick', () => {
    expect(cues.map((c) => hapticFor(c, 'ios'))).toEqual([
      { kind: 'impact', style: 'light' },
      { kind: 'impact', style: 'medium' },
      { kind: 'impact', style: 'soft' },
      { kind: 'notification', type: 'warning' },
      { kind: 'notification', type: 'success' },
    ]);
  });

  it("uses Android's haptics engine, not the vibrator", () => {
    expect(cues.map((c) => hapticFor(c, 'android'))).toEqual([
      { kind: 'android', type: 'clock-tick' },
      { kind: 'android', type: 'context-click' },
      { kind: 'android', type: 'virtual-key-release' },
      { kind: 'android', type: 'reject' },
      { kind: 'android', type: 'confirm' },
    ]);
  });

  it('calls the matching native API', () => {
    haptic('place');
    haptic('solved');
    expect(Haptics.impactAsync).toHaveBeenCalledWith('medium');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('never throws when the device refuses', async () => {
    (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(new Error('no taptic engine'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => haptic('pick')).not.toThrow();
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    expect(warn).toHaveBeenCalledWith('Haptic "pick" failed', expect.any(Error));
    warn.mockRestore();
  });
});
