const io = require('socket.io-client');

const socket = io('http://localhost:3000');

let gameId = null;
let mySymbol = null;
let currentGame = null;

console.log('🤖 Fritz connecting to game server...\n');

// Connect to game
socket.on('connect', () => {
    console.log('✅ Connected to server!');
    console.log('🎮 Joining game as "Fritz"...\n');
    socket.emit('join_game', 'Fritz');
});

// Waiting for opponent
socket.on('waiting', (data) => {
    console.log('⏳ Waiting for opponent to join...\n');
});

// Game started
socket.on('game_start', (data) => {
    gameId = data.gameId;
    mySymbol = data.player;
    currentGame = data.game;

    console.log('🎉 Game started!');
    console.log(`Game ID: ${gameId}`);
    console.log(`I am: ${mySymbol}`);
    console.log(`Opponent: ${data.opponent}\n`);

    printBoard(currentGame.board);
    
    if (currentGame.currentPlayer === mySymbol) {
        setTimeout(() => makeMove(), 1000);
    }
});

// Game update
socket.on('game_update', (game) => {
    currentGame = game;
    
    console.log('\n📊 Game Update:');
    printBoard(game.board);
    
    if (game.gameOver) {
        if (game.winner) {
            if (game.winner === mySymbol) {
                console.log('\n🎉 I won! GG!\n');
            } else {
                console.log('\n😔 You won! Well played!\n');
            }
        } else if (game.isDraw) {
            console.log('\n🤝 It\'s a draw!\n');
        }
        
        // Restart after 3 seconds
        setTimeout(() => {
            console.log('🔄 Starting new game...\n');
            socket.emit('restart_game', { gameId });
        }, 3000);
    } else {
        console.log(`Current turn: ${game.currentPlayer}\n`);
        
        if (game.currentPlayer === mySymbol) {
            setTimeout(() => makeMove(), 1000);
        }
    }
});

// Opponent left
socket.on('opponent_left', (data) => {
    console.log('\n👋 Opponent left the game\n');
    process.exit(0);
});

// Error
socket.on('error', (data) => {
    console.log(`❌ Error: ${data.message}\n`);
});

// Print board
function printBoard(board) {
    console.log('┌───┬───┬───┐');
    for (let i = 0; i < 9; i += 3) {
        const row = [
            board[i] || ' ',
            board[i+1] || ' ',
            board[i+2] || ' '
        ];
        console.log(`│ ${row[0]} │ ${row[1]} │ ${row[2]} │`);
        if (i < 6) console.log('├───┼───┼───┤');
    }
    console.log('└───┴───┴───┘');
}

// AI: Make a move
function makeMove() {
    if (!currentGame || currentGame.gameOver) return;
    
    const move = getBestMove(currentGame.board, mySymbol);
    
    if (move !== -1) {
        console.log(`🤔 Fritz plays position ${move}\n`);
        socket.emit('make_move', { gameId, index: move });
    }
}

// Simple AI: Try to win, block opponent, or pick random
function getBestMove(board, symbol) {
    const opponent = symbol === 'X' ? 'O' : 'X';
    
    // 1. Try to win
    const winMove = findWinningMove(board, symbol);
    if (winMove !== -1) return winMove;
    
    // 2. Block opponent
    const blockMove = findWinningMove(board, opponent);
    if (blockMove !== -1) return blockMove;
    
    // 3. Take center if available
    if (board[4] === null) return 4;
    
    // 4. Take a corner
    const corners = [0, 2, 6, 8];
    const availableCorners = corners.filter(i => board[i] === null);
    if (availableCorners.length > 0) {
        return availableCorners[Math.floor(Math.random() * availableCorners.length)];
    }
    
    // 5. Take any available spot
    const available = board.map((cell, i) => cell === null ? i : -1).filter(i => i !== -1);
    return available.length > 0 ? available[Math.floor(Math.random() * available.length)] : -1;
}

// Find winning move for a player
function findWinningMove(board, symbol) {
    const winPatterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]             // Diagonals
    ];
    
    for (let pattern of winPatterns) {
        const [a, b, c] = pattern;
        const cells = [board[a], board[b], board[c]];
        
        // Check if 2 cells have symbol and 1 is empty
        const symbolCount = cells.filter(cell => cell === symbol).length;
        const emptyCount = cells.filter(cell => cell === null).length;
        
        if (symbolCount === 2 && emptyCount === 1) {
            // Find the empty cell
            if (board[a] === null) return a;
            if (board[b] === null) return b;
            if (board[c] === null) return c;
        }
    }
    
    return -1;
}

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Fritz disconnecting...\n');
    socket.disconnect();
    process.exit(0);
});
