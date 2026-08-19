const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScoreElement = document.getElementById('final-score');

// Game state
let gameRunning = false;
let score = 0;
let speed = 5;
let animationId;
let frameCount = 0;

// Road markings
let lines = [];
for (let i = 0; i < 6; i++) {
    lines.push({ y: i * 120 });
}

// Player bike
const player = {
    x: canvas.width / 2 - 15,
    y: canvas.height - 100,
    width: 30,
    height: 60,
    color: '#0ff',
    speed: 6,
    dx: 0
};

// Obstacles
let obstacles = [];
const obstacleColors = ['#f0f', '#ff0', '#f00', '#0f0'];

// Input handling
let rightPressed = false;
let leftPressed = false;

document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'd') rightPressed = true;
    if (e.key === 'ArrowLeft' || e.key === 'a') leftPressed = true;
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'd') rightPressed = false;
    if (e.key === 'ArrowLeft' || e.key === 'a') leftPressed = false;
});

// Touch controls
canvas.addEventListener('touchstart', (e) => {
    // Prevent default to stop scrolling
    if (e.target === canvas || e.target.tagName === 'BUTTON') {
        // do not prevent default for buttons to allow clicks
    } else {
        e.preventDefault(); 
    }
    
    if (e.target !== canvas) return;
    
    const touchX = e.touches[0].clientX;
    const canvasRect = canvas.getBoundingClientRect();
    const x = touchX - canvasRect.left;
    if (x < canvas.width / 2) {
        leftPressed = true;
        rightPressed = false;
    } else {
        rightPressed = true;
        leftPressed = false;
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    leftPressed = false;
    rightPressed = false;
});

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);
    
    // Bike body
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.roundRect(0, 0, player.width, player.height, 5);
    ctx.fill();
    ctx.shadowBlur = 15;
    ctx.shadowColor = player.color;
    
    // Bike details (wheels)
    ctx.fillStyle = '#111';
    ctx.shadowBlur = 0;
    // Front wheel
    ctx.fillRect(player.width / 2 - 4, -10, 8, 15);
    // Back wheel
    ctx.fillRect(player.width / 2 - 4, player.height - 5, 8, 15);
    
    // Windshield/light
    ctx.fillStyle = '#fff';
    ctx.fillRect(player.width / 2 - 5, 10, 10, 15);
    
    ctx.restore();
}

function drawObstacles() {
    obstacles.forEach(obs => {
        ctx.save();
        ctx.translate(obs.x, obs.y);
        
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.roundRect(0, 0, obs.width, obs.height, 5);
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = obs.color;
        
        ctx.fillStyle = '#111';
        ctx.shadowBlur = 0;
        ctx.fillRect(obs.width / 2 - 6, -5, 12, 10);
        ctx.fillRect(obs.width / 2 - 6, obs.height - 5, 12, 10);
        
        ctx.fillStyle = '#222';
        ctx.fillRect(5, 15, obs.width - 10, 20);
        
        ctx.restore();
    });
}

function drawRoad() {
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Side borders
    ctx.fillStyle = '#444';
    ctx.fillRect(0, 0, 10, canvas.height);
    ctx.fillRect(canvas.width - 10, 0, 10, canvas.height);
    
    // Center dashed line
    ctx.fillStyle = '#fff';
    lines.forEach(line => {
        ctx.fillRect(canvas.width / 2 - 5, line.y, 10, 60);
        line.y += speed;
        if (line.y > canvas.height) {
            line.y = -60;
        }
    });
}

function spawnObstacle() {
    // Increase spawn rate as score increases
    let spawnRate = Math.max(30, 80 - Math.floor(score / 50));
    
    if (frameCount % spawnRate === 0) {
        const width = 35;
        const height = 70;
        const x = 10 + Math.random() * (canvas.width - 20 - width);
        const y = -height;
        const color = obstacleColors[Math.floor(Math.random() * obstacleColors.length)];
        
        // Ensure no overlapping obstacles
        let overlap = false;
        for (let obs of obstacles) {
            if (y < obs.y + obs.height + 30 && x < obs.x + obs.width + 10 && x + width + 10 > obs.x) {
                overlap = true;
                break;
            }
        }
        
        if (!overlap) {
            obstacles.push({ x, y, width, height, color });
        }
    }
}

function update() {
    if (!gameRunning) return;
    
    // Player movement
    if (rightPressed && player.x < canvas.width - player.width - 10) {
        player.x += player.speed;
    }
    if (leftPressed && player.x > 10) {
        player.x -= player.speed;
    }
    
    // Update obstacles
    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        obs.y += speed * 0.7; // Obstacles move slower than road line
        
        // Collision detection
        if (player.x < obs.x + obs.width - 5 &&
            player.x + player.width - 5 > obs.x &&
            player.y < obs.y + obs.height - 5 &&
            player.y + player.height - 5 > obs.y) {
            gameOver();
        }
        
        // Remove off-screen obstacles and increase score
        if (obs.y > canvas.height) {
            obstacles.splice(i, 1);
            i--;
            score += 10;
            scoreElement.innerText = score;
            
            // Increase difficulty
            if (score % 100 === 0) {
                speed += 0.5;
            }
        }
    }
    
    spawnObstacle();
    frameCount++;
}

function draw() {
    drawRoad();
    drawObstacles();
    drawPlayer();
}

function gameLoop() {
    update();
    draw();
    if (gameRunning) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

function startGame() {
    gameRunning = true;
    score = 0;
    speed = 5;
    frameCount = 0;
    scoreElement.innerText = score;
    obstacles = [];
    player.x = canvas.width / 2 - 15;
    leftPressed = false;
    rightPressed = false;
    
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
    
    gameLoop();
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    finalScoreElement.innerText = score;
    gameOverScreen.classList.add('active');
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Initial draw to render background behind start screen
drawRoad();
drawPlayer();
