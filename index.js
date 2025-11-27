const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors()); // Важно для работы фронтэнда с Render
const server = http.createServer(app);

// НОВОЕ: Временное хранилище сообщений в памяти сервера
const chatMessages = {}; 

// Настройка Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*", // Разрешить подключение с любого домена (для теста)
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;

io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    console.log(`Пользователь подключен: ${userId}`);

    socket.on('joinChat', ({ chatId }) => {
        // Отключение от предыдущих комнат и присоединение к новой
        socket.rooms.forEach(room => {
            if (room !== socket.id) socket.leave(room);
        });
        socket.join(chatId);
        console.log(`Пользователь ${userId} присоединился к чату: ${chatId}`);
    });

    // НОВОЕ: Обработчик для загрузки истории
    socket.on('loadHistory', ({ chatId }) => {
        const history = chatMessages[chatId] || [];
        socket.emit('chatHistory', history); // Отправляем историю только этому клиенту
        console.log(`Отправлена история чата ${chatId}: ${history.length} сообщений.`);
    });

    socket.on('sendMessage', (data) => {
        // Логика сохранения в in-memory хранилище
        if (!chatMessages[data.chatId]) {
            chatMessages[data.chatId] = [];
        }
        
        // Сохраняем и ограничиваем историю (последние 100 сообщений)
        chatMessages[data.chatId].push(data);
        if (chatMessages[data.chatId].length > 100) {
            chatMessages[data.chatId].shift(); 
        }

        console.log('Сообщение получено и сохранено:', data);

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
