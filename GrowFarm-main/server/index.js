const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const port = process.env.PORT || 8000;
const socketport = process.env.SOCKET_PORT || 7000;
const cookieparser = require('cookie-parser');
var cors = require('cors');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
});
const db = require('./config/mongoose');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));// always write first as a middle ware
app.use(cors());
app.use(cookieparser());// this both middleware is needed to run before router

// socket

const server = require('http').createServer(app);

const chatSockets = require('./config/chat_sockets').chatSockets(server);

server.listen(socketport, function (err) {
    if (err) {
        console.log("Error to start socket!!!");
        return;
    }

    console.log("socket is running on the port: ", socketport);
})

app.use('/', require('./routes/index_route'));
app.use(express.static('static'));

app.listen(port, function (err) {
    if (err) {
        console.log("Error to start server!!!");
        return;
    }

    console.log("Server is running on the port: ", port);
})