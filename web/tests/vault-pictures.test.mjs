import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

function source(path) {
  return stripTypeScriptTypes(readFileSync(new URL(path, import.meta.url), 'utf8'))
    .replace(/^import[\s\S]*?;\r?\n/gm, '').replace(/^export /gm, '');
}

function pictures({ unreadable = false } = {}) {
  const drawn = [];
  const context = {
    File, Blob, Uint8Array, atob,
    VAULT_COVER_TYPE: 'Unsupported image', VAULT_FILE_TYPE: 'Unsupported file',
    VAULT_FILE_EMPTY: 'Empty file', VAULT_FILE_TOO_BIG: 'File too big',
    VAULT_ADD_QUESTION: '', VAULT_ADD_YES: '', VAULT_ADD_NO: '',
    Image: class {
      naturalWidth = 64;
      naturalHeight = 32;
      set src(value) {
        this.source = value;
        if (unreadable && !value.startsWith('data:image/jpeg;')) this.onerror();
        else this.onload();
      }
    },
    document: {
      createElement: (tag) => {
        assert.equal(tag, 'canvas');
        return {
          getContext: () => ({
            drawImage: (image) => drawn.push(image.source),
            fillRect: () => {},
          }),
          toBlob: (callback, type) => callback(new Blob(['encoded image pixels'], { type })),
        };
      },
    },
  };
  vm.createContext(context);
  vm.runInContext(`${source('../app/utils/vault/vaultAdd.ts')}
    ${source('../app/utils/vault/vaultAylaFill.ts')}
    this.aylaPictures = aylaPictures;
    this.checkVaultFile = checkVaultFile;`, context);
  return { ...context, drawn };
}

function proposal(mimeType) {
  return {
    logo: { data: btoa('website image'), mimeType, source: 'example.com' },
    logoDocument: null, logoBox: null, coverDocument: null, coverBox: null,
  };
}

for (const mimeType of ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/x-icon', 'image/vnd.microsoft.icon']) {
  test(`an Ayla website logo of type ${mimeType} becomes an image the vault accepts`, async () => {
    const { aylaPictures, checkVaultFile, drawn } = pictures();
    const result = await aylaPictures(proposal(mimeType), [], { documents: [] }, true, false);
    assert.equal(result.logo.name, 'logo.png');
    assert.equal(result.logo.type, 'image/png');
    assert.equal(checkVaultFile(result.logo, 'cover'), null);
    assert.equal(result.logoSource, 'example.com');
    assert.equal(result.cover, null);
    assert.equal(drawn.length, 1);
    assert.ok(drawn[0].startsWith(`data:${mimeType};base64,`));
  });
}

test('an unreadable website logo is left out without blocking the evidence', async () => {
  const { aylaPictures } = pictures({ unreadable: true });
  const result = await aylaPictures(proposal('image/webp'), [], { documents: [] }, true, false);
  assert.equal(result.logo, null);
  assert.equal(result.logoSource, null);
});

test('an unreadable website logo falls back to the logo Ayla found in the document', async () => {
  const { aylaPictures, checkVaultFile } = pictures({ unreadable: true });
  const proposed = { ...proposal('image/webp'), logoDocument: 0, logoBox: { x: 0, y: 0, width: 0.5, height: 0.5 } };
  const files = [new File(['document'], 'bewijs.pdf', { type: 'application/pdf' })];
  const result = await aylaPictures(proposed, files, { documents: [{ image: btoa('document page') }] }, true, false);
  assert.equal(result.logo.name, 'logo.jpg');
  assert.equal(checkVaultFile(result.logo, 'cover'), null);
  assert.equal(result.logoSource, null);
});

test('an existing logo is kept without decoding a website logo', async () => {
  const { aylaPictures, drawn } = pictures();
  const result = await aylaPictures(proposal('image/webp'), [], { documents: [] }, false, false);
  assert.equal(result.logo, null);
  assert.equal(drawn.length, 0);
});
