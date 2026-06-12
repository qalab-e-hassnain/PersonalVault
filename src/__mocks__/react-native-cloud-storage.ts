// Jest mock for react-native-cloud-storage
export const CloudStorage = {
  writeFile: jest.fn(async () => {}),
  readFile: jest.fn(async () => ''),
  deleteFile: jest.fn(async () => {}),
  fileExists: jest.fn(async () => false),
  listFiles: jest.fn(async () => []),
  isAvailable: jest.fn(async () => true),
  scope: { appData: 'appData' },
};
export const CloudStorageScope = { AppData: 'AppData' };
export const CloudStorageProvider = { ICloud: 'icloud', GoogleDrive: 'googledrive' };
