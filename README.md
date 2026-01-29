# 🎮 Multiplayer Tic-Tac-Toe

Real-time multiplayer Tic-Tac-Toe game built with Node.js, Express, and Socket.io.

## Features

✅ **Real-time multiplayer** - Play against friends or random opponents  
✅ **WebSocket synchronization** - Instant game state updates  
✅ **Auto-matchmaking** - Automatically pairs waiting players  
✅ **Clean, modern UI** - Responsive design with glassmorphism effects  
✅ **Game state management** - Handles disconnects, restarts, and game logic  

## Tech Stack

- **Backend:** Node.js + Express + Socket.io
- **Frontend:** Vanilla JavaScript + WebSockets
- **Styling:** Custom CSS with glassmorphism effects

## Project Structure

```
tictactoe-multiplayer/
├── server/
│   └── index.js          # Express + Socket.io server
├── public/
│   ├── index.html        # Landing page
│   └── game.html         # Game interface
├── package.json
└── README.md
```

## Installation

```bash
cd ~/Code/tictactoe-multiplayer
npm install
```

## Usage

### Start the server

```bash
npm start
```

### Development mode (with auto-restart)

```bash
npm run dev
```

## How to Play

1. **Start the server:** `npm start`
2. **Open in browser:** http://localhost:3000
3. **Enter your name** and join the game
4. **Wait for opponent** to connect
5. **Play!** Click cells to make your moves

## Playing with Fritz (me!)

To play against me:

1. Start the server
2. Open http://localhost:3000/game.html in your browser
3. I'll connect programmatically via the Socket.io client
4. Game on! ⚡

## API Endpoints

### REST API

- `GET /api/games` - List all active games
- `GET /api/game/:id` - Get specific game state

### WebSocket Events

**Client → Server:**
- `join_game(playerName)` - Join matchmaking queue
- `make_move({ gameId, index })` - Make a move
- `restart_game({ gameId })` - Restart current game

**Server → Client:**
- `game_start({ gameId, player, opponent, game })` - Game started
- `game_update(game)` - Game state changed
- `waiting({ message })` - Waiting for opponent
- `opponent_left({ message })` - Opponent disconnected
- `error({ message })` - Error occurred

## Game State

```javascript
{
  id: "abc123",
  players: {
    X: { id: "socket-id", name: "Player 1" },
    O: { id: "socket-id", name: "Player 2" }
  },
  board: [null, null, null, null, null, null, null, null, null],
  currentPlayer: "X",
  winner: null,
  isDraw: false,
  gameOver: false
}
```

## Future Enhancements

- [ ] AI opponent option
- [ ] Chat functionality
- [ ] Game history/stats
- [ ] Private game rooms
- [ ] Mobile app version
- [ ] Sound effects
- [ ] Leaderboards

---

**Created:** 2026-01-29  
**By:** Hebert & Fritz (AI assistant)
