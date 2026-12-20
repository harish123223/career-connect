// server.js
require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/database');
const { initSocket } = require('./socket');

const PORT = process.env.PORT || 5000;
const CLIENT_URL = require('./config/origins');

// Create HTTP server from Express app
const httpServer = http.createServer(app);

// Attach Socket.io with CORS matching Express config
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialise Socket.io chat handlers
initSocket(io);

// Mongoose reconnects after a lost connection. Initial failures need
// a separate retry, for example when an Atlas cluster is resuming.
async function startDatabase(delay = 5000) {
  try {
    await connectDB();
    try {
      await require('./config/provision')();
    } catch (err) {
      console.error('Initial setup failed', err.code || err.name);
    }
  } catch (error) {
    const reason = error.code || error.cause?.code || error.name;
    console.error('Database startup failed (%s). Retrying in %d seconds.', reason, delay/1000);
    setTimeout(() => startDatabase(Math.min(delay * 2, 60000)), delay);
  }
}
if (!(process.env.MONGO_URI || process.env.MONGODB_URI) || !process.env.JWT_SECRET) {
  throw new Error('Set MONGO_URI and JWT_SECRET before starting the API.');
}
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log('CareerConnect HTTP and Socket.IO listening on port %s', PORT);
  startDatabase();
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err.message);
  process.exit(1);
});
