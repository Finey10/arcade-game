const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const modeText = document.getElementById('modeText');

const tetrisBtn = document.getElementById('tetrisBtn');
const snakeBtn = document.getElementById('snakeBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');

let currentGame = 'tetris';
let paused = false;
let score = 0;

function updateScore() {
  scoreEl.innerText = score;

  let key = currentGame + '_highscore';
  let high = localStorage.getItem(key) || 0;

  if (score > high) {
    localStorage.setItem(key, score);
    high = score;
  }

  highScoreEl.innerText = high;
}

function resetGame() {
  score = 0;
  updateScore();

  if (currentGame === 'snake') {
    initSnake();
  } else {
    initTetris();
  }
}

/* =====================================================
   SNAKE GAME
===================================================== */

const gridSize = 20;
let snake;
let food;
let dx;
let dy;

function initSnake() {
  canvas.width = 400;
  canvas.height = 400;

  snake = [{ x: 200, y: 200 }];
  food = randomFood();

  dx = gridSize;
  dy = 0;
}

function randomFood() {
  return {
    x: Math.floor(Math.random() * 20) * gridSize,
    y: Math.floor(Math.random() * 20) * gridSize,
  };
}

function drawSnake() {
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'lime';

  snake.forEach(part => {
    ctx.fillRect(part.x, part.y, gridSize, gridSize);
  });

  ctx.fillStyle = 'red';
  ctx.fillRect(food.x, food.y, gridSize, gridSize);
}

function updateSnake() {
  if (paused) return;

  const head = {
    x: snake[0].x + dx,
    y: snake[0].y + dy,
  };

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    updateScore();
    food = randomFood();
  } else {
    snake.pop();
  }

  if (
    head.x < 0 ||
    head.y < 0 ||
    head.x >= canvas.width ||
    head.y >= canvas.height
  ) {
    resetGame();
  }

  for (let i = 1; i < snake.length; i++) {
    if (head.x === snake[i].x && head.y === snake[i].y) {
      resetGame();
    }
  }

  drawSnake();
}

/* =====================================================
   TETRIS GAME
===================================================== */

const arenaWidth = 10;
const arenaHeight = 20;
const blockSize = 30;

let arena;
let player;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

const colors = [
  null,
  '#FF0D72',
  '#0DC2FF',
  '#0DFF72',
  '#F538FF',
  '#FF8E0D',
  '#FFE138',
  '#3877FF',
];

function createMatrix(w, h) {
  const matrix = [];

  while (h--) {
    matrix.push(new Array(w).fill(0));
  }

  return matrix;
}

function createPiece(type) {
  if (type === 'T') {
    return [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ];
  }

  if (type === 'O') {
    return [
      [2, 2],
      [2, 2],
    ];
  }

  if (type === 'L') {
    return [
      [0, 3, 0],
      [0, 3, 0],
      [0, 3, 3],
    ];
  }

  return [
    [4, 4],
    [4, 4],
  ];
}

function initTetris() {
  canvas.width = 300;
  canvas.height = 600;

  arena = createMatrix(arenaWidth, arenaHeight);

  player = {
    pos: { x: 0, y: 0 },
    matrix: null,
  };

  playerReset();
}

function playerReset() {
  const pieces = 'TOL';

  player.matrix =
    createPiece(
      pieces[
        (pieces.length * Math.random()) | 0
      ]
    );

  player.pos.y = 0;
  player.pos.x = 3;
}

function collide() {
  const m = player.matrix;
  const o = player.pos;

  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (
        m[y][x] !== 0 &&
        (arena[y + o.y] &&
          arena[y + o.y][x + o.x]) !== 0
      ) {
        return true;
      }
    }
  }

  return false;
}

function merge() {
  player.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        arena[y + player.pos.y][x + player.pos.x] = value;
      }
    });
  });
}

function drawMatrix(matrix, offset) {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        ctx.fillStyle = colors[value];

        ctx.fillRect(
          (x + offset.x) * blockSize,
          (y + offset.y) * blockSize,
          blockSize,
          blockSize
        );
      }
    });
  });
}

function drawTetris() {
  ctx.fillStyle = 'black';

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  drawMatrix(arena, { x: 0, y: 0 });
  drawMatrix(player.matrix, player.pos);
}

function playerDrop() {
  player.pos.y++;

  if (collide()) {
    player.pos.y--;

    merge();

    playerReset();

    score += 10;
    updateScore();
  }

  dropCounter = 0;
}

function rotate(matrix) {
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < y; x++) {
      [matrix[x][y], matrix[y][x]] = [
        matrix[y][x],
        matrix[x][y],
      ];
    }
  }

  matrix.forEach(row => row.reverse());
}

function updateTetris(time = 0) {
  if (paused) return;

  const deltaTime = time - lastTime;
  lastTime = time;

  dropCounter += deltaTime;

  if (dropCounter > dropInterval) {
    playerDrop();
  }

  drawTetris();

  requestAnimationFrame(updateTetris);
}

/* =====================================================
   CONTROLS
===================================================== */

document.addEventListener('keydown', e => {

  /* Snake Controls */

  if (currentGame === 'snake') {

    if (e.key === 'ArrowUp' && dy === 0) {
      dx = 0;
      dy = -gridSize;
    }

    if (e.key === 'ArrowDown' && dy === 0) {
      dx = 0;
      dy = gridSize;
    }

    if (e.key === 'ArrowLeft' && dx === 0) {
      dx = -gridSize;
      dy = 0;
    }

    if (e.key === 'ArrowRight' && dx === 0) {
      dx = gridSize;
      dy = 0;
    }
  }

  /* Tetris Controls */

  if (currentGame === 'tetris') {

    if (e.key === 'ArrowLeft') {
      player.pos.x--;

      if (collide()) {
        player.pos.x++;
      }
    }

    if (e.key === 'ArrowRight') {
      player.pos.x++;

      if (collide()) {
        player.pos.x--;
      }
    }

    if (e.key === 'ArrowDown') {
      playerDrop();
    }

    if (e.key === 'ArrowUp') {
      rotate(player.matrix);
    }
  }
});

/* =====================================================
   BUTTONS
===================================================== */

pauseBtn.addEventListener('click', () => {
  paused = !paused;

  pauseBtn.innerText =
    paused ? 'Resume' : 'Pause';
});

resetBtn.addEventListener('click', () => {
  resetGame();
});

tetrisBtn.addEventListener('click', () => {

  currentGame = 'tetris';

  modeText.innerText = 'Tetris';

  score = 0;

  updateScore();

  initTetris();

  updateTetris();
});

snakeBtn.addEventListener('click', () => {

  currentGame = 'snake';

  modeText.innerText = 'Snake';

  score = 0;

  updateScore();

  initSnake();
});

/* =====================================================
   START GAME
===================================================== */

initTetris();

updateScore();

updateTetris();

setInterval(() => {

  if (currentGame === 'snake') {
    updateSnake();
  }

}, 100);