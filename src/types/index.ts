export type ItemCategory =
  | 'bank'
  | 'card'
  | 'password'
  | 'investment'
  | 'property'
  | 'document'
  | 'identity'
  | 'note';

export type FieldType = 'text' | 'password' | 'number' | 'date' | 'url' | 'seed';

export interface ItemField {
  label: string;
  value: string;
  type: FieldType;
  masked: boolean;
}

export interface VaultItem {
  id: string;
  category: ItemCategory;
  title: string;
  fields: ItemField[];
  notes: string;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface Attachment {
  id: string;
  itemId: string;
  filename: string;
  mime: string;
  blobPath: string;
  size: number;
  createdAt: number;
}

export type VaultStatus = 'uninitialized' | 'locked' | 'unlocked';
