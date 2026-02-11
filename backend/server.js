import { createServer } from 'node:http';
import express from 'express';
import { Server } from 'socket.io';

const app = express();
const server = createServer(app);

let room = 'group'
const io = new Server(server,
    {
        cors: {
            origin: '*',
        },
    }
);

io.on("connection", (socket) => {
    // console.log("User is connected", socket.id)

    socket.on('joinRoom', async (userName, groupName) => {
        // console.log(`The COnnected username is ${userName}`);
        room = groupName;
        await socket.join(room)

        // io.to(room).emit('roomnotice', username)
        socket.to(room).emit('roomNotice', userName, groupName)
    })

    socket.on('chatMessage', (msg) => {
        socket.to(room).emit('chatMessage', msg)
    });

    socket.on('typing', (userName) => {
        socket.to(room).emit('typing', userName)
    });
    
    socket.on('stopTyping', (userName) => {
        socket.to(room).emit('stopTyping', userName)
    });
});

server.listen(3000, () => {
    console.log("Server is runnig on port:3000")
})