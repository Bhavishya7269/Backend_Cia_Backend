const path = require('node:path');
const { Writable } = require('node:stream');
const { createInterface } = require('node:readline/promises');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { createUser, validEmail } = require('../models/User');
const { users } = require('../config/storage');

async function readPassword() {
  if (!process.stdin.isTTY) {
    let value = '';
    for await (const chunk of process.stdin) value += chunk;
    return value.replace(/\r?\n$/, '');
  }
  const silent = new Writable({ write(chunk, encoding, done) { done(); } });
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true });
  try {
    process.stdout.write('Choose admin password (8 characters minimum, input hidden): ');
    return await prompt.question('');
  } finally {
    prompt.close();
    process.stdout.write('\n');
  }
}

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  if (!validEmail(email)) throw new Error('Usage: npm run create-admin -- your-email@example.com');
  if ((await users.list()).some((u) => u.role === 'admin')) throw new Error('An administrator already exists');
  await createUser({ name: 'Support Administrator', email, password: await readPassword() }, 'admin', true);
  console.log('Administrator created. Use this email and password in the local Postman environment.');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
