const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors()); // Важно для работы фронтэнда с Render
const server = http.createServer(app);

// Настройка Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*", // Разрешить подключение с любого домена (для теста)
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;

io.on('connection', (socket) => {
    console.log(`Пользователь подключен: ${socket.handshake.query.userId}`);

    socket.on('joinChat', ({ chatId }) => {
        // Отключение от предыдущих комнат и присоединение к новой
        socket.rooms.forEach(room => {
            if (room !== socket.id) socket.leave(room);
        });
        socket.join(chatId);
        console.log(`Пользователь ${socket.handshake.query.userId} присоединился к чату: ${chatId}`);
    });

    socket.on('sendMessage', (data) => {
        // Здесь должна быть логика сохранения в БД
        console.log('Сообщение получено:', data);

        // Отправка сообщения всем в комнате (чате)
        io.to(data.chatId).emit('chatMessage', data);
    });

    socket.on('disconnect', () => {
        console.log('Пользователь отключен');
    });
});

server.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});
