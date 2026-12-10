const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const dataDirectory = process.env.DATA_DIR || path.join(__dirname, '..', 'data');

function validateRecords(records, filename) {
  if (!Array.isArray(records)) {
    throw new Error(`${filename} must contain a JSON array`);
  }
  const ids = new Set();
  for (const record of records) {
    if (!record || typeof record.id !== 'string' || !record.id.trim()) {
      throw new Error(`Every record in ${filename} must have a string ID`);
    }
    if (ids.has(record.id)) {
      throw new Error(`Duplicate ID in ${filename}`);
    }
    ids.add(record.id);
  }
}

function collection(filename) {
  const file = path.join(dataDirectory, filename);
  let pending = Promise.resolve();

  // Run the entire read/change/write operation before starting the next one.
  function enqueue(operation) {
    const result = pending.then(operation);
    pending = result.catch(() => {}); // A failed request must not block the queue.
    return result;
  }

  async function read() {
    let contents;
    try {
      contents = await fs.readFile(file, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await fs.mkdir(dataDirectory, { recursive: true });
      await fs.writeFile(file, '[]\n', { flag: 'wx', mode: 0o600 });
      return [];
    }
    let records;
    try {
      records = JSON.parse(contents);
    } catch (cause) {
      throw new Error(`Invalid JSON in ${filename}`, { cause });
    }
    validateRecords(records, filename);
    return records;
  }

  async function save(records) {
    validateRecords(records, filename);
    const temporaryFile = `${file}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporaryFile, JSON.stringify(records, null, 2) + '\n', {
        flag: 'wx', mode: 0o600,
      });
      await fs.rename(temporaryFile, file);
    } finally {
      await fs.rm(temporaryFile, { force: true });
    }
  }

  return {
    list: () => enqueue(read),

    findById: (id) => enqueue(async () => {
      const records = await read();
      return records.find((record) => record.id === id) || null;
    }),

    create: (record, checkExisting) => enqueue(async () => {
      const records = await read();
      if (checkExisting) checkExisting(records);
      records.push(record);
      await save(records);
      return record;
    }),

    // The callback receives the latest record while its file is locked by the queue.
    update: (id, change) => enqueue(async () => {
      const records = await read();
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) return null;
      const updated = change(records[index]);
      if (updated?.id !== id) throw new Error('A record ID cannot change');
      records[index] = updated;
      await save(records);
      return updated;
    }),

    remove: (id) => enqueue(async () => {
      const records = await read();
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) return null;
      const [removed] = records.splice(index, 1);
      await save(records);
      return removed;
    }),
  };
}

const users = collection('users.json');
const tickets = collection('tickets.json');

async function initialize() {
  await Promise.all([users.list(), tickets.list()]);
}

module.exports = { initialize, users, tickets };
