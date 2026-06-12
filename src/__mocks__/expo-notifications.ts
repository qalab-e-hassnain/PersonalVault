// Jest mock for expo-notifications
export const scheduleNotificationAsync = jest.fn(async () => 'mock-id');
export const cancelScheduledNotificationAsync = jest.fn(async () => {});
export const cancelAllScheduledNotificationsAsync = jest.fn(async () => {});
export const getAllScheduledNotificationsAsync = jest.fn(async () => []);
export const requestPermissionsAsync = jest.fn(async () => ({ status: 'granted' }));
export const getPermissionsAsync = jest.fn(async () => ({ status: 'granted' }));
export const setNotificationHandler = jest.fn();
export const addNotificationReceivedListener = jest.fn(() => ({ remove: jest.fn() }));
export const addNotificationResponseReceivedListener = jest.fn(() => ({ remove: jest.fn() }));
export const AndroidNotificationPriority = { HIGH: 'high', DEFAULT: 'default' };
