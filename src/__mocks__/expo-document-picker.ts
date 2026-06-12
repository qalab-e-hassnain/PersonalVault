// Jest mock for expo-document-picker
export const getDocumentAsync = jest.fn(async () => ({
  canceled: true,
  assets: [],
}));
