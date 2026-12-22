/* Jest setup: replaces native modules the app uses with in-memory versions. */

// Saved progress lives in memory during tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// No real device insets in tests.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Haptics are fire-and-forget; record calls instead of buzzing.
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Rigid: 'rigid', Soft: 'soft' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  AndroidHaptics: {
    Clock_Tick: 'clock-tick',
    Context_Click: 'context-click',
    Virtual_Key_Release: 'virtual-key-release',
    Reject: 'reject',
    Confirm: 'confirm',
  },
}));

// The Home screen art is drawn with Skia, which cannot render in Jest.
jest.mock('../src/features/home/MobileArt', () => ({ MobileArt: () => null }));
