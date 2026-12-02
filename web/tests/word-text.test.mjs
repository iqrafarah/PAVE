import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { plainTextFromWordXml, wordPictures, wordText } from '../app/utils/vault/vaultWordText.ts';

// A zip file as Word writes it: each part deflated (or stored), with a central directory at the end.
function zip(parts) {
  const files = [];
  const directory = [];
  let offset = 0;
  for (const part of parts) {
    const raw = Buffer.from(part.data);
    const body = part.deflate ? deflateRawSync(raw) : raw;
    const name = Buffer.from(part.name);
    const method = part.deflate ? 8 : 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    files.push(local, name, body);
    directory.push(central, name);
    offset += local.length + name.length + body.length;
  }
  const directoryBytes = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(parts.length, 8);
  end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(directoryBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  const all = Buffer.concat([...files, directoryBytes, end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

test('a Word document is read with its letterhead first, as on iOS', async () => {
  const document = '<w:document><w:body><w:p><w:r><w:t>Certificaat</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t xml:space="preserve">Professional Scrum Master I </w:t></w:r><w:r><w:t>&amp; Agile</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t>Behaald:</w:t><w:tab/><w:t>12 juni 2025</w:t></w:r></w:p></w:body></w:document>';
  const header = '<w:hdr><w:p><w:r><w:t>Scrum.org</w:t></w:r></w:p></w:hdr>';
  const file = zip([
    { name: '[Content_Types].xml', data: '<Types/>' },
    { name: 'word/document.xml', data: document, deflate: true },
    { name: 'word/header1.xml', data: header },
  ]);
  assert.equal(await wordText(file), 'Scrum.org\n\nCertificaat\nProfessional Scrum Master I & Agile\nBehaald:\t12 juni 2025');
});

test('the pictures come out in the order Word numbered them, without icons or drawings', async () => {
  const png = '\u0089PNG' + 'x'.repeat(2000);
  const file = zip([
    { name: 'word/document.xml', data: '<w:document/>', deflate: true },
    { name: 'word/media/image10.png', data: png + '10', deflate: true },
    { name: 'word/media/image2.png', data: png + '2' },
    { name: 'word/media/icon.png', data: '\u0089PNG tiny' },
    { name: 'word/media/drawing.emf', data: png },
  ]);
  const pictures = await Promise.all((await wordPictures(file)).map(async (blob) => Buffer.from(await blob.arrayBuffer()).toString('latin1').slice(-2)));
  assert.deepEqual(pictures, ['x2', '10']);
});

test('something that is not a Word file gives nothing', async () => {
  assert.equal(await wordText(new TextEncoder().encode('geen zip').buffer), null);
  assert.equal(plainTextFromWordXml('<x/>'), '');
});
