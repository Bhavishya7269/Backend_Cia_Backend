const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('Phase 3 JSON storage', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'support-storage-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  process.env.DATA_DIR = directory;
  const { initialize, users, tickets } = require('../config/storage');
  const ticketFile = path.join(directory, 'tickets.json');

  await t.test('missing files start as empty arrays', async () => {
    await initialize();
    for (const name of ['users.json', 'tickets.json']) {
      assert.deepEqual(JSON.parse(await fs.readFile(path.join(directory, name))), []);
    }
  });

  await t.test('create, list, find, update and delete work in both collections', async () => {
    for (const store of [users, tickets]) {
      const record = { id: 'demo', label: 'Original' };
      await store.create(record);
      assert.deepEqual(await store.list(), [record]);
      assert.deepEqual(await store.findById('demo'), record);
      await store.update('demo', (current) => ({ ...current, label: 'Edited' }));
      assert.equal((await store.remove('demo')).label, 'Edited');
      assert.equal(await store.findById('demo'), null);
      assert.equal(await store.update('demo', () => record), null);
      assert.equal(await store.remove('demo'), null);
    }
  });

  await t.test('overlapping creates and updates preserve every change', async () => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => tickets.create({ id: String(i) })));
    assert.equal((await tickets.list()).length, 20);
    await tickets.create({ id: 'conversation', messages: [] });
    await Promise.all(Array.from({ length: 20 }, (_, i) =>
      tickets.update('conversation', (current) => ({
        ...current, messages: [...current.messages, i],
      }))
    ));
    assert.deepEqual((await tickets.findById('conversation')).messages,
      Array.from({ length: 20 }, (_, i) => i));
  });

  await t.test('invalid changes preserve records and the next write succeeds', async () => {
    const before = await fs.readFile(ticketFile, 'utf8');
    await assert.rejects(tickets.create({ id: '0' }), /Duplicate ID/);
    await assert.rejects(tickets.create({}), /string ID/);
    await assert.rejects(tickets.update('0', () => ({ id: 'other' })), /cannot change/);
    assert.equal(await fs.readFile(ticketFile, 'utf8'), before);
    await tickets.create({ id: 'after-failure', subject: 'Saved on disk' });
  });

  await t.test('a fresh Node process reads the saved ticket', () => {
    const output = execFileSync(process.execPath, ['-e',
      "require('./config/storage').tickets.findById('after-failure').then(ticket => console.log(ticket.subject))",
    ], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(output.trim(), 'Saved on disk');
  });

  await t.test('malformed and invalid files survive a rejected write byte for byte', async () => {
    for (const invalid of ['{broken', '{}', '[{}]', '[{"id":"a"},{"id":"a"}]']) {
      await fs.writeFile(ticketFile, invalid);
      await assert.rejects(tickets.create({ id: 'new' }));
      assert.equal(await fs.readFile(ticketFile, 'utf8'), invalid);
    }
  });
});
