const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Game state
const games = new Map();
const waitingPlayers = [];

// Generate unique game ID
function generateGameId() {
  return Math.random().toString(36).substring(2, 9);
}

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // Player wants to join a game
  socket.on('join_game', (playerName) => {
    console.log(`${playerName} (${socket.id}) wants to join a game`);

    // Check if there's a waiting player
    if (waitingPlayers.length > 0) {
      const opponent = waitingPlayers.shift();
      const gameId = generateGameId();

      // Create new game
      const game = {
        id: gameId,
        players: {
          X: { id: opponent.id, name: opponent.name },
          O: { id: socket.id, name: playerName }
        },
        board: Array(9).fill(null),
        currentPlayer: 'X',
        winner: null,
        isDraw: false,
        gameOver: false
      };

      games.set(gameId, game);

      // Join both players to the game room
      socket.join(gameId);
      opponent.socket.join(gameId);

      // Notify both players
      io.to(opponent.id).emit('game_start', {
        gameId,
        player: 'X',
        opponent: playerName,
        game
      });

      io.to(socket.id).emit('game_start', {
        gameId,
        player: 'O',
        opponent: opponent.name,
        game
      });

      console.log(`Game ${gameId} started: ${opponent.name} (X) vs ${playerName} (O)`);
    } else {
      // No opponent available, add to waiting list
      waitingPlayers.push({
        id: socket.id,
        name: playerName,
        socket: socket
      });

      socket.emit('waiting', { message: 'Waiting for opponent...' });
      console.log(`${playerName} is waiting for an opponent`);
    }
  });

  // Player makes a move
  socket.on('make_move', ({ gameId, index }) => {
    const game = games.get(gameId);
    
    if (!game) {
      socket.emit('error', { message: 'Game not found' });
      return;
    }

    // Determine which player this socket is
    const playerId = socket.id;
    let playerSymbol = null;
    
    if (game.players.X.id === playerId) {
      playerSymbol = 'X';
    } else if (game.players.O.id === playerId) {
      playerSymbol = 'O';
    }

    // Validate move
    if (!playerSymbol) {
      socket.emit('error', { message: 'You are not in this game' });
      return;
    }

    if (game.currentPlayer !== playerSymbol) {
      socket.emit('error', { message: 'Not your turn' });
      return;
    }

    if (game.board[index] !== null) {
      socket.emit('error', { message: 'Cell already taken' });
      return;
    }

    if (game.gameOver) {
      socket.emit('error', { message: 'Game is over' });
      return;
    }

    // Make the move
    game.board[index] = playerSymbol;

    // Check for winner
    const winner = checkWinner(game.board);
    if (winner) {
      game.winner = winner;
      game.gameOver = true;
    } else if (game.board.every(cell => cell !== null)) {
      // Check for draw
      game.isDraw = true;
      game.gameOver = true;
    } else {
      // Switch player
      game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';
    }

    // Broadcast updated game state to both players
    io.to(gameId).emit('game_update', game);

    if (game.gameOver) {
      console.log(`Game ${gameId} ended: ${winner ? winner + ' wins!' : 'Draw'}`);
    }
  });

  // Player wants to restart
  socket.on('restart_game', ({ gameId }) => {
    const game = games.get(gameId);
    
    if (!game) return;

    // Reset game state
    game.board = Array(9).fill(null);
    game.currentPlayer = 'X';
    game.winner = null;
    game.isDraw = false;
    game.gameOver = false;

    io.to(gameId).emit('game_update', game);
    console.log(`Game ${gameId} restarted`);
  });

  // Player disconnects
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);

    // Remove from waiting list
    const waitingIndex = waitingPlayers.findIndex(p => p.id === socket.id);
    if (waitingIndex > -1) {
      waitingPlayers.splice(waitingIndex, 1);
    }

    // Find and end any active games
    games.forEach((game, gameId) => {
      if (game.players.X.id === socket.id || game.players.O.id === socket.id) {
        // Notify opponent
        const opponentId = game.players.X.id === socket.id ? 
          game.players.O.id : game.players.X.id;
        
        io.to(opponentId).emit('opponent_left', {
          message: 'Your opponent has left the game'
        });

        games.delete(gameId);
        console.log(`Game ${gameId} ended due to disconnect`);
      }
    });
  });
});

// Helper function to check for winner
function checkWinner(board) {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
  ];

  for (let pattern of winPatterns) {
    const [a, b, c] = pattern;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }

  return null;
}

// REST API endpoints
app.get('/api/games', (req, res) => {
  const gameList = Array.from(games.values()).map(g => ({
    id: g.id,
    players: g.players,
    gameOver: g.gameOver,
    winner: g.winner
  }));
  res.json({ games: gameList, waiting: waitingPlayers.length });
});

app.get('/api/game/:id', (req, res) => {
  const game = games.get(req.params.id);
  if (game) {
    res.json(game);
  } else {
    res.status(404).json({ error: 'Game not found' });
  }
});

// Start server
server.listen(PORT, () => {
  console.log(`\n🎮 Tic-Tac-Toe Multiplayer Server`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`🌐 Open http://localhost:${PORT} to play`);
  console.log(`\n👥 Waiting for players to connect...\n`);
});
