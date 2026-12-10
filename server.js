const path = require('node:path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env'), quiet: true });
const storage = require('./config/storage');
const { createUser, validEmail, validPassword } = require('./models/User');

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(require('./middleware/loggerMiddleware'));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Support API is running' });
});
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/tickets', require('./routes/ticketRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use((req, res) => res.status(404).json({ success: false, error: 'Route not found' }));
app.use(require('./middleware/errorMiddleware'));

async function start() {
  require('./utils/generateToken').signingKey();
  await storage.initialize();
  await bootstrapAdmin();
  const server = app.listen(port, '0.0.0.0');
  server.on('listening', () => {
    console.log(`Support API listening on port ${server.address().port}`);
  });
  server.on('error', reportStartupError);
}

async function bootstrapAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!validEmail(email) || !validPassword(password)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL and a valid BOOTSTRAP_ADMIN_PASSWORD (8–72 bytes) are required');
  }
  const existing = await storage.users.list();
  if (existing.some((user) => user.role === 'admin')) return;
  await createUser({ name: 'Support Administrator', email, password }, 'admin', true);
  console.log(`Bootstrap administrator created for ${email}`);
}

function reportStartupError(error) {
  console.error(`Could not start the server: ${error.message}`);
  process.exitCode = 1;
}

start().catch(reportStartupError);
