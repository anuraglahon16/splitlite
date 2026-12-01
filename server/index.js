// SplitLite API entry point. Run with: node index.js  (port 3001)
const express = require('express');
const cors = require('cors');
require('./db'); // opens server/data.db and creates the schema if missing

const authRoutes = require('./routes/auth');
const groupRoutes = require('./routes/groups');

const PORT = 3001;
const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/groups', groupRoutes);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Not found' });
});

// Malformed JSON bodies and unexpected errors
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid_json', message: 'Request body must be valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'server_error', message: 'Something went wrong. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`SplitLite API listening on http://localhost:${PORT}`);
});
