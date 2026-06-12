// Jest mock for expo-file-system
const files = new Map<string, string>();
export const documentDirectory = '/mock/documents/';
export const cacheDirectory = '/mock/cache/';
export const writeAsStringAsync = jest.fn(async (uri: string, content: string) => { files.set(uri, content); });
export const readAsStringAsync = jest.fn(async (uri: string) => files.get(uri) ?? '');
export const deleteAsync = jest.fn(async (uri: string) => { files.delete(uri); });
export const getInfoAsync = jest.fn(async (uri: string) => ({ exists: files.has(uri), uri, size: (files.get(uri) ?? '').length, isDirectory: false, modificationTime: 0 }));
export const makeDirectoryAsync = jest.fn(async () => {});
export const copyAsync = jest.fn(async ({ from, to }: { from: string; to: string }) => { files.set(to, files.get(from) ?? ''); });
export const EncodingType = { Base64: 'base64', UTF8: 'utf8' };
