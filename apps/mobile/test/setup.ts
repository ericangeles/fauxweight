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
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// The Home screen art is drawn with Skia, which cannot render in Jest.
jest.mock('../src/features/home/MobileArt', () => ({ MobileArt: () => null }));
