const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// Serve os arquivos do front-end (HTML, Canvas, CSS) da pasta 'public'
app.use(express.static(path.join(__dirname, 'public')));

const jogadores = {};

io.on('connection', (socket) => {
  console.log(`[PANIC SHOT] Conectado: ${socket.id}`);

  // Registra um novo jogador no servidor
  jogadores[socket.id] = {
    id: socket.id,
    x: Math.floor(Math.random() * 400) + 100,
    y: Math.floor(Math.random() * 400) + 100,
    angulo: 0,
    vivo: true,
    municao: 1
  };

  // Envia a lista de jogadores atuais para quem acabou de entrar
  socket.emit('jogadoresAtuais', jogadores);

  // Notifica os outros participantes
  socket.broadcast.emit('novoJogador', jogadores[socket.id]);

  // Atualização contínua de posição enviada pelo joystick do celular
  socket.on('moverse', (dados) => {
    if (jogadores[socket.id] && jogadores[socket.id].vivo) {
      jogadores[socket.id].x = dados.x;
      jogadores[socket.id].y = dados.y;
      jogadores[socket.id].angulo = dados.angulo;
      socket.broadcast.emit('jogadorMoveu', jogadores[socket.id]);
    }
  });

  // Evento central do Panic Shot: Disparo de Arma
  socket.on('atirar', () => {
    const atirador = jogadores[socket.id];
    if (atirador && atirador.vivo && atirador.municao > 0) {
      atirador.municao -= 1;

      // Dispara o alerta global com coordenadas para todos os celulares ativos
      io.emit('alertaDisparo', {
        atiradorId: socket.id,
        origemX: atirador.x,
        origemY: atirador.y
      });

      console.log(`[BANG!] Disparo efetuado por ${socket.id} em (${atirador.x}, ${atirador.y})`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[PANIC SHOT] Desconectado: ${socket.id}`);
    delete jogadores[socket.id];
    io.emit('jogadorDesconectou', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor Panic Shot rodando na porta ${PORT}`);
});
