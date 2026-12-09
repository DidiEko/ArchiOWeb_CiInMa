import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import app from './app.js';
import { authenticateToken } from './middlewares/authenticate.js';
import Game from './models/Game.js';
import { applyTap } from './game/conquest.js';
import { getRound } from './game/rounds.js';

const port = process.env.PORT ?? 3000;

try {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL est manquante.');
  }

  await mongoose.connect(process.env.DATABASE_URL);
  console.log('Connexion à MongoDB réussie.');

  const httpServer = createServer(app);
  const io = new Server(httpServer);
  app.set('io', io);

  io.use(async (socket, next) => {
    const { user, message } = await authenticateToken(
      socket.handshake.auth.token
    );

    if (!user) {
      return next(new Error(message));
    }

    socket.data.userId = user.id;
    return next();
  });

  io.on('connection', (socket) => {
    socket.on('lobby:subscribe', async (gameId, reply) => {
      if (typeof reply !== 'function') return;

      if (typeof gameId !== 'string' || !mongoose.isObjectIdOrHexString(gameId)) {
        return reply({ ok: false, message: 'Identifiant de partie invalide.' });
      }

      try {
        const game = await Game.exists({
          _id: gameId,
          players: socket.data.userId
        });

        if (!game) {
          return reply({ ok: false, message: 'Tu ne fais pas partie de ce salon.' });
        }

        await socket.join(`game:${game._id}`);
        const currentGame = await Game.findOne({
          _id: game._id,
          players: socket.data.userId
        }).select('createdBy players miniGames settings status');

        if (!currentGame) {
          await socket.leave(`game:${game._id}`);
          return reply({ ok: false, message: 'Ce salon n’est plus accessible.' });
        }

        return reply({
          ok: true,
          serverNow: Date.now(),
          round: getRound(currentGame.id),
          lobby: {
            gameId: currentGame.id,
            createdBy: currentGame.createdBy.toString(),
            players: currentGame.players.map((id) => id.toString()),
            miniGames: currentGame.miniGames.map((id) => id.toString()),
            settings: currentGame.settings,
            status: currentGame.status
          }
        });
      } catch {
        return reply({ ok: false, message: 'Impossible de s’abonner au salon.' });
      }
    });
    socket.on('round:paint', (gameId, tap, reply) => {
      if (typeof reply !== 'function') return;

      if (
        typeof gameId !== 'string' ||
        !mongoose.isObjectIdOrHexString(gameId)
      ) {
        return reply({
          ok: false,
          message: 'Identifiant de partie invalide.'
        });
      }

      const id = gameId.toLowerCase();
      const room = `game:${id}`;

      if (!socket.rooms.has(room)) {
        return reply({
          ok: false,
          message: 'Tu dois être abonné à ce salon.'
        });
      }

      const round = getRound(id);

      if (!round) {
        return reply({
          ok: false,
          message: 'Aucune manche disponible pour cette partie.'
        });
      }

      const result = applyTap(round, socket.data.userId, tap);

      if (!result.ok) {
        return reply(result);
      }

      if (result.changedCells.length > 0) {
        io.to(room).emit('round:cellPainted', {
          gameId: id,
          changedCells: result.changedCells
        });
      }

      return reply(result);
    });
  });

  httpServer.listen(port, () => {
    console.log(`Serveur démarré sur http://localhost:${port}`);
  });
} catch {
  console.error('Connexion à MongoDB impossible. Vérifie la configuration.');
  process.exit(1);
}