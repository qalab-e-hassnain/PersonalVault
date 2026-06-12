import { importFromCSV } from '@/src/utils/importCSV';

const CHROME_CSV = `name,url,username,password
Gmail,https://mail.google.com,user@gmail.com,mypassword123
GitHub,https://github.com,developer,gh-token-xyz`;

const BITWARDEN_CSV = `folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp
Social,,login,Facebook,,,,https://facebook.com,fb@example.com,fbpass123,
Banking,,login,Chase,,,,https://chase.com,user123,bankpass456,`;

describe('importFromCSV — Chrome', () => {
  it('detects Chrome format', () => {
    const { source } = importFromCSV(CHROME_CSV);
    expect(source).toBe('chrome');
  });
  it('imports correct count', () => {
    expect(importFromCSV(CHROME_CSV).items).toHaveLength(2);
  });
  it('maps title correctly', () => {
    const items = importFromCSV(CHROME_CSV).items;
    expect(items[0]!.title).toBe('Gmail');
  });
  it('marks password field as masked', () => {
    const items = importFromCSV(CHROME_CSV).items;
    const pwField = items[0]!.fields.find((f) => f.label === 'Password');
    expect(pwField?.masked).toBe(true);
  });
  it('sets category to password', () => {
    expect(importFromCSV(CHROME_CSV).items[0]!.category).toBe('password');
  });
});

describe('importFromCSV — Bitwarden', () => {
  it('detects Bitwarden format', () => {
    expect(importFromCSV(BITWARDEN_CSV).source).toBe('bitwarden');
  });
  it('imports 2 items', () => {
    expect(importFromCSV(BITWARDEN_CSV).items).toHaveLength(2);
  });
});

describe('importFromCSV — edge cases', () => {
  it('handles empty content', () => {
    expect(importFromCSV('').items).toHaveLength(0);
  });
  it('handles CSV with only header', () => {
    expect(importFromCSV('name,url,username,password').items).toHaveLength(0);
  });
  it('each imported item gets a unique id', () => {
    const ids = importFromCSV(CHROME_CSV).items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
