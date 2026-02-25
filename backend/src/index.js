import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import config from './config.js';
import { listFiles, getMediaPath } from './fileService.js';
import { handleClientConnection } from './wsHandler.js';

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// List available media files
app.get('/api/files', (req, res) => {
  res.json({ files: listFiles() });
});

// Serve media files statically
app.use('/api/files', express.static(getMediaPath()));

const server = createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  handleClientConnection(ws);
});

server.listen(config.port, () => {
  console.log(`[Server] Running on http://localhost:${config.port}`);
  console.log(`[Server] WebSocket on ws://localhost:${config.port}/ws`);
  console.log(`[Server] Media directory: ${getMediaPath()}`);
  console.log(`[Server] Azure deployment: ${config.azure.deployment}`);
});
