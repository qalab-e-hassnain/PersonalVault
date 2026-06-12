// Category field templates — pre-filled forms for each item type.
// Users can add/remove fields; templates are just the defaults.

import type { ItemField, ItemCategory } from '@/src/types';

type TemplateField = Omit<ItemField, 'value'> & { placeholder?: string };

export const CATEGORY_TEMPLATES: Record<ItemCategory, TemplateField[]> = {
  bank: [
    { label: 'Bank name', type: 'text', masked: false },
    { label: 'Account title', type: 'text', masked: false },
    { label: 'Account / IBAN', type: 'text', masked: true },
    { label: 'Branch', type: 'text', masked: false },
    { label: 'SWIFT / BIC', type: 'text', masked: false },
    { label: 'Linked phone', type: 'text', masked: false },
    { label: 'Login username', type: 'text', masked: false },
    { label: 'Login password', type: 'password', masked: true },
  ],
  card: [
    { label: 'Card name', type: 'text', masked: false },
    { label: 'Card number', type: 'number', masked: true, placeholder: '•••• •••• •••• ••••' },
    { label: 'Expiry', type: 'text', masked: false, placeholder: 'MM/YY' },
    { label: 'CVV', type: 'number', masked: true, placeholder: '•••' },
    { label: 'PIN', type: 'number', masked: true },
    { label: 'Bank', type: 'text', masked: false },
    { label: 'Billing address', type: 'text', masked: false },
  ],
  password: [
    { label: 'Service', type: 'text', masked: false },
    { label: 'URL', type: 'url', masked: false },
    { label: 'Username / Email', type: 'text', masked: false },
    { label: 'Password', type: 'password', masked: true },
    { label: 'TOTP secret', type: 'seed', masked: true },
  ],
  investment: [
    { label: 'Platform', type: 'text', masked: false },
    { label: 'Account ID', type: 'text', masked: true },
    { label: 'Login username', type: 'text', masked: false },
    { label: 'Login password', type: 'password', masked: true },
    { label: 'Seed phrase', type: 'seed', masked: true },
    { label: 'Current value note', type: 'text', masked: false },
  ],
  property: [
    { label: 'Type', type: 'text', masked: false },
    { label: 'Address', type: 'text', masked: false },
    { label: 'Registry number', type: 'text', masked: true },
    { label: 'Ownership doc ref', type: 'text', masked: false },
  ],
  document: [
    { label: 'Document type', type: 'text', masked: false },
    { label: 'Reference number', type: 'text', masked: true },
    { label: 'Issuer', type: 'text', masked: false },
    { label: 'Issue date', type: 'date', masked: false },
    { label: 'Expiry', type: 'date', masked: false },
  ],
  identity: [
    { label: 'Type', type: 'text', masked: false, placeholder: 'National ID / Passport / etc.' },
    { label: 'Full name', type: 'text', masked: false },
    { label: 'ID number', type: 'text', masked: true },
    { label: 'Nationality', type: 'text', masked: false },
    { label: 'Date of birth', type: 'date', masked: false },
    { label: 'Issue date', type: 'date', masked: false },
    { label: 'Expiry', type: 'date', masked: false },
  ],
  note: [
    { label: 'Content', type: 'text', masked: false },
  ],
};

export const CATEGORY_ICONS: Record<ItemCategory, string> = {
  bank: '🏦',
  card: '💳',
  password: '🔑',
  investment: '📈',
  property: '🏠',
  document: '📄',
  identity: '🪪',
  note: '📝',
};

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  bank: 'Bank account',
  card: 'Card',
  password: 'Password',
  investment: 'Investment',
  property: 'Property',
  document: 'Document',
  identity: 'Identity',
  note: 'Note',
};

export function buildDefaultFields(category: ItemCategory): ItemField[] {
  return CATEGORY_TEMPLATES[category].map((t) => ({
    label: t.label,
    value: '',
    type: t.type,
    masked: t.masked,
  }));
}
