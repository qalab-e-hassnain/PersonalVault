// Jest mock for expo-screen-capture
export const preventScreenCaptureAsync = jest.fn(async () => {});
export const allowScreenCaptureAsync = jest.fn(async () => {});
export const addScreenshotListener = jest.fn(() => ({ remove: jest.fn() }));
export const isAvailableAsync = jest.fn(async () => true);
