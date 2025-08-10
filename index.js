require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const messagesRoutes = require('./routes/messages');
const verifyToken = require('./middleware/auth');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

// serve client preview (optional)
app.use(express.static(path.join(__dirname, '..', 'client')));

app.use('/api/auth', authRoutes);
app.use('/api/users', verifyToken, usersRoutes);
app.use('/api/messages', verifyToken, messagesRoutes);

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Map userId -> socketId(s)
const onlineUsers = new Map();

io.use((socket, next) => {
  // JWT token expected in auth: { token }
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) return next();
  const jwt = require('jsonwebtoken');
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = payload.id;
    return next();
  } catch (err) {
    console.log('Socket auth failed', err.message);
    return next();
  }
});

io.on('connection', (socket) => {
  console.log('socket connected', socket.id, 'userId=', socket.userId);
  if (socket.userId) {
    const arr = onlineUsers.get(String(socket.userId)) || [];
    arr.push(socket.id);
    onlineUsers.set(String(socket.userId), arr);
  }

  socket.on('private_message', async ({ to, content }) => {
    try {
      const msg = new Message({ from: socket.userId, to, content });
      await msg.save();

      // emit to recipient sockets
      const recipientSockets = onlineUsers.get(String(to)) || [];
      recipientSockets.forEach(sid => io.to(sid).emit('private_message', msg));

      // emit to sender sockets (so sender gets message with id/timestamp)
      const senderSockets = onlineUsers.get(String(socket.userId)) || [];
      senderSockets.forEach(sid => io.to(sid).emit('private_message', msg));
    } catch (err) {
      console.error('Error saving message:', err);
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      const arr = onlineUsers.get(String(socket.userId)) || [];
      const filtered = arr.filter(sid => sid !== socket.id);
      if (filtered.length) onlineUsers.set(String(socket.userId), filtered);
      else onlineUsers.delete(String(socket.userId));
    }
    console.log('socket disconnected', socket.id);
  });
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
