const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#game-overlay");
const overlayEyebrow = document.querySelector("#overlay-eyebrow");
const overlayTitle = document.querySelector("#overlay-title");
const overlayMessage = document.querySelector("#overlay-message");
const startButton = document.querySelector("#start-button");
const coinCount = document.querySelector("#coin-count");
const progressFill = document.querySelector("#progress-fill");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WORLD_WIDTH = 3820;
const GROUND_Y = 450;
const PLATFORM_DEPTH = 100;
const PLAYER_SCALE = 1.2;
const PLAYER_WIDTH = 34 * PLAYER_SCALE;
const PLAYER_HEIGHT = 46 * PLAYER_SCALE;
const GRAVITY = 1800;
const SPEED = 270;
const JUMP_SPEED = 690;

const platforms = [
    { x: 0, y: GROUND_Y, width: 700 },
    { x: 830, y: GROUND_Y, width: 590 },
    { x: 1540, y: GROUND_Y, width: 720 },
    { x: 2400, y: GROUND_Y, width: 600 },
    { x: 3130, y: GROUND_Y, width: 690 },
    { x: 390, y: 355, width: 125 },
    { x: 910, y: 365, width: 145 },
    { x: 1190, y: 320, width: 125 },
    { x: 1720, y: 350, width: 135 },
    { x: 1995, y: 315, width: 125 },
    { x: 2540, y: 355, width: 150 },
    { x: 2805, y: 320, width: 125 },
    { x: 3280, y: 355, width: 140 },
];

const spikes = [
    { x: 1080, width: 48 },
    { x: 1340, width: 48 },
    { x: 1870, width: 48 },
    { x: 2160, width: 48 },
    { x: 2440, width: 48 },
    { x: 2730, width: 48 },
    { x: 3440, width: 48 },
];

const coins = [
    { x: 455, y: 315 },
    { x: 1065, y: 325 },
    { x: 1250, y: 280 },
    { x: 1800, y: 310 },
    { x: 2055, y: 275 },
    { x: 2620, y: 315 },
    { x: 2865, y: 280 },
    { x: 3350, y: 315 },
];

const input = { left: false, right: false, jump: false, jumpRequested: false };
const player = { x: 80, y: GROUND_Y - PLAYER_HEIGHT, vx: 0, vy: 0, grounded: true, facing: 1 };
let cameraX = 0;
let gameState = "ready";
let collectedCoins = 0;
let lastTime = 0;
let elapsed = 0;
let invulnerableTime = 0;

function resetGame(state = "ready") {
    input.left = false;
    input.right = false;
    input.jump = false;
    input.jumpRequested = false;
    player.x = 80;
    player.y = GROUND_Y - PLAYER_HEIGHT;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    cameraX = 0;
    collectedCoins = 0;
    invulnerableTime = 0;
    for (const coin of coins) coin.collected = false;
    updateHud();
    gameState = state;
    overlay.classList.toggle("is-hidden", state === "playing");
    if (state === "ready") showOverlay("READY, ADVENTURER?", "冒険に出発！", "ジャンプで穴やトゲを避けて、島のゴールを目指そう。", "ゲームスタート");
}

function showOverlay(eyebrow, title, message, buttonText) {
    overlayEyebrow.textContent = eyebrow;
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    startButton.innerHTML = `${buttonText} <span aria-hidden="true">→</span>`;
    overlay.classList.remove("is-hidden");
}

function updateHud() {
    coinCount.textContent = collectedCoins;
    progressFill.style.width = `${Math.min(100, (player.x / (WORLD_WIDTH - 170)) * 100)}%`;
}

function startGame() {
    if (gameState === "won") resetGame("playing");
    else gameState = "playing";
    overlay.classList.add("is-hidden");
}

function update(delta) {
    elapsed += delta;
    if (gameState !== "playing") return;

    invulnerableTime = Math.max(0, invulnerableTime - delta);
    const direction = Number(input.right) - Number(input.left);
    player.vx = direction * SPEED;
    if (direction !== 0) player.facing = direction;
    const previousX = player.x;
    player.x = Math.max(0, Math.min(WORLD_WIDTH - PLAYER_WIDTH, player.x + player.vx * delta));

    if (input.jumpRequested && player.grounded) {
        player.vy = -JUMP_SPEED;
        player.grounded = false;
        input.jumpRequested = false;
    }

    const previousBottom = player.y + PLAYER_HEIGHT;
    player.vy += GRAVITY * delta;
    player.y += player.vy * delta;
    player.grounded = false;

    for (const platform of platforms) {
        const overlapsHorizontally = player.x + PLAYER_WIDTH > platform.x && player.x < platform.x + platform.width;
        const crossedTop = previousBottom <= platform.y && player.y + PLAYER_HEIGHT >= platform.y;
        if (player.vy >= 0 && overlapsHorizontally && crossedTop) {
            player.y = platform.y - PLAYER_HEIGHT;
            player.vy = 0;
            player.grounded = true;
        } else if (player.y < HEIGHT + PLATFORM_DEPTH && player.y + PLAYER_HEIGHT > platform.y) {
            if (player.vx > 0 && previousX + PLAYER_WIDTH <= platform.x && player.x + PLAYER_WIDTH > platform.x) {
                player.x = platform.x - PLAYER_WIDTH;
            } else if (player.vx < 0 && previousX >= platform.x + platform.width && player.x < platform.x + platform.width) {
                player.x = platform.x + platform.width;
            }
        }
    }

    for (const spike of spikes) {
        const overlapsHorizontally = player.x + PLAYER_WIDTH - 5 > spike.x && player.x + 5 < spike.x + spike.width;
        const overlapsVertically = player.y + PLAYER_HEIGHT > GROUND_Y - 22 && player.y < GROUND_Y;
        if (overlapsHorizontally && overlapsVertically && invulnerableTime === 0) {
            player.x = Math.max(80, player.x - 180);
            player.y = GROUND_Y - PLAYER_HEIGHT;
            player.vy = 0;
            player.grounded = true;
            invulnerableTime = 1;
        }
    }

    if (player.y > HEIGHT + 100) {
        player.x = Math.max(80, player.x - 260);
        player.y = GROUND_Y - PLAYER_HEIGHT;
        player.vy = 0;
        player.grounded = true;
    }

    for (const coin of coins) {
        if (coin.collected) continue;
        const dx = player.x + PLAYER_WIDTH / 2 - coin.x;
        const dy = player.y + PLAYER_HEIGHT / 2 - coin.y;
        if (Math.hypot(dx, dy) < 34) {
            coin.collected = true;
            collectedCoins += 1;
        }
    }

    cameraX = Math.max(0, Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.34));
    updateHud();

    if (player.x > WORLD_WIDTH - 180) {
        gameState = "won";
        showOverlay("WORLD CLEAR", "やったね！ゴール！", `集めたコインは ${collectedCoins} 枚。空の島をクリアしました！`, "もう一度遊ぶ");
    }
}

function draw() {
    drawSky();
    drawLandscape();
    ctx.save();
    ctx.translate(-cameraX, 0);
    drawPlatforms();
    drawCoins();
    drawSpikes();
    drawGoal();
    drawPlayer();
    ctx.restore();
}

function drawSky() {
    ctx.fillStyle = "#1a1c3c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (let i = 0; i < 38; i += 1) {
        const x = (i * 97 + 43 - cameraX * 0.08) % (WIDTH + 40);
        const y = 24 + ((i * 67) % 270);
        ctx.fillStyle = i % 5 === 0 ? "#f4d35e" : "#c8d6f0";
        ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }

    ctx.fillStyle = "#f4d35e";
    ctx.fillRect(772, 72, 48, 8);
    ctx.fillRect(764, 80, 64, 8);
    ctx.fillRect(756, 88, 80, 32);
    ctx.fillRect(764, 120, 64, 8);
    ctx.fillRect(772, 128, 48, 8);
    ctx.fillStyle = "#1a1c3c";
    ctx.fillRect(804, 72, 32, 16);
    ctx.fillRect(812, 88, 24, 16);

    ctx.fillStyle = "#7188b9";

    for (let i = 0; i < 7; i += 1) {
        const cloudWorldX = i * 390 + 80;
        const x = ((cloudWorldX - cameraX * 0.22) % (WIDTH + 230) + WIDTH + 230) % (WIDTH + 230) - 100;
        const y = 85 + (i % 3) * 55;
        drawCloud(x, y);
    }
}

function drawCloud(x, y) {
    ctx.fillRect(x - 34, y + 4, 68, 16);
    ctx.fillRect(x - 20, y - 4, 44, 12);
    ctx.fillRect(x - 4, y - 12, 24, 12);
}

function drawLandscape() {
    const offset = cameraX * 0.12;
    ctx.fillStyle = "#49366f";
    ctx.beginPath();
    ctx.moveTo(-100, 365);
    for (let x = -160; x <= WIDTH + 160; x += 160) {
        const pointX = x - (offset % 160);
        ctx.lineTo(pointX + 40, 332);
        ctx.lineTo(pointX + 80, 300);
        ctx.lineTo(pointX + 120, 332);
        ctx.lineTo(pointX + 160, 365);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#344b68";
    ctx.beginPath();
    ctx.moveTo(-100, 407);
    for (let x = -190; x <= WIDTH + 190; x += 190) {
        const pointX = x - ((cameraX * 0.22) % 190);
        ctx.lineTo(pointX + 48, 374);
        ctx.lineTo(pointX + 95, 342);
        ctx.lineTo(pointX + 142, 374);
        ctx.lineTo(pointX + 190, 407);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();
}

function drawPlatforms() {
    for (const platform of platforms) {
        ctx.fillStyle = "#8b5a3c";
        ctx.fillRect(platform.x, platform.y, platform.width, HEIGHT - platform.y + PLATFORM_DEPTH);
        ctx.fillStyle = "#65a84f";
        ctx.fillRect(platform.x, platform.y, platform.width, 11);
        ctx.fillStyle = "#b6d957";
        ctx.fillRect(platform.x, platform.y, platform.width, 4);
        ctx.fillStyle = "#a36a45";
        for (let x = platform.x + 16; x < platform.x + platform.width; x += 42) {
            ctx.fillRect(x, platform.y + 31, 16, 5);
            ctx.fillRect(x + 13, platform.y + 64, 18, 5);
        }
    }
}

function drawCoins() {
    for (const coin of coins) {
        if (coin.collected) continue;
        const bob = Math.sin(elapsed * 4 + coin.x) * 4;
        const y = coin.y + bob;
        ctx.fillStyle = "#b97828";
        ctx.fillRect(coin.x - 8, y - 10, 16, 20);
        ctx.fillStyle = "#f4d35e";
        ctx.fillRect(coin.x - 5, y - 12, 10, 24);
        ctx.fillStyle = "#fff1a8";
        ctx.fillRect(coin.x - 2, y - 8, 3, 16);
    }
}

function drawSpikes() {
    for (const spike of spikes) {
        ctx.fillStyle = "#c94f45";
        ctx.beginPath();
        ctx.moveTo(spike.x, GROUND_Y);
        ctx.lineTo(spike.x + spike.width / 2, GROUND_Y - 22);
        ctx.lineTo(spike.x + spike.width, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f4d35e";
        ctx.fillRect(spike.x + spike.width / 2, GROUND_Y - 18, 4, 8);
    }
}

function drawGoal() {
    const x = WORLD_WIDTH - 125;
    ctx.fillStyle = "#f4d35e";
    ctx.fillRect(x, 310, 8, 140);
    ctx.fillStyle = "#e76f51";
    ctx.fillRect(x + 8, 312, 52, 12);
    ctx.fillRect(x + 8, 324, 40, 12);
    ctx.fillRect(x + 8, 336, 28, 12);
    ctx.fillStyle = "#fff1a8";
    ctx.fillRect(x + 12, 316, 12, 4);
    ctx.fillStyle = "#b6d957";
    ctx.fillRect(x - 12, GROUND_Y, 32, 4);
}

function drawPlayer() {
    if (invulnerableTime > 0 && Math.floor(invulnerableTime * 12) % 2 === 0) return;
    const worldX = player.x;
    const worldY = player.y;
    const bounce = player.grounded ? Math.sin(elapsed * 12) * (Math.abs(player.vx) > 0 ? 2 : 0) : 0;

    ctx.fillStyle = "rgba(26, 28, 60, 0.45)";
    ctx.fillRect(worldX + 5, worldY + PLAYER_HEIGHT + 2, PLAYER_WIDTH - 10, 4);

    ctx.save();
    ctx.translate(worldX, worldY);
    ctx.scale(PLAYER_SCALE, PLAYER_SCALE);
    const x = 0;
    const y = 0;

    ctx.fillStyle = "#263a78";
    ctx.fillRect(x + 4, y + 17 + bounce, 27, 25);
    ctx.fillStyle = "#9dc7dd";
    ctx.fillRect(x + 7, y + 2 + bounce, 20, 20);
    ctx.fillStyle = "#11192f";
    ctx.fillRect(x + 4, y - 2 + bounce, 27, 8);
    ctx.fillRect(x + 2, y + 4 + bounce, 5, 5);
    ctx.fillStyle = "#f4d35e";
    ctx.fillRect(x + (player.facing > 0 ? 22 : 12), y + 10 + bounce, 4, 4);
    ctx.fillStyle = "#11192f";
    ctx.fillRect(x + 5, y + 23 + bounce, 24, 4);
    ctx.fillStyle = "#9dc7dd";
    ctx.fillRect(x + 2, y + 25 + bounce, 5, 8);
    ctx.fillRect(x + 28, y + 25 + bounce, 5, 8);
    ctx.fillStyle = "#e76f51";
    ctx.fillRect(x + 5, y + 41 + bounce, 11, 5);
    ctx.fillRect(x + 20, y + 41 + bounce, 11, 5);
    ctx.restore();
}

function frame(time) {
    const delta = Math.min((time - lastTime) / 1000 || 0, 1 / 30);
    lastTime = time;
    update(delta);
    draw();
    requestAnimationFrame(frame);
}

function setControl(control, pressed) {
    if (control === "jump" && pressed && !input.jump) {
        input.jump = true;
        input.jumpRequested = true;
    }
    else if (control !== "jump") input[control] = pressed;
}

window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) event.preventDefault();
    if (key === "arrowleft" || key === "a") setControl("left", true);
    if (key === "arrowright" || key === "d") setControl("right", true);
    if (key === "arrowup" || key === "w" || key === " ") setControl("jump", true);
});

window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") setControl("left", false);
    if (key === "arrowright" || key === "d") setControl("right", false);
    if (key === "arrowup" || key === "w" || key === " ") input.jump = false;
});

document.querySelectorAll("[data-control]").forEach((button) => {
    const control = button.dataset.control;
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        setControl(control, true);
    });
    const release = () => {
        if (control === "jump") input.jump = false;
        else setControl(control, false);
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
});

window.addEventListener("blur", () => {
    input.left = false;
    input.right = false;
    input.jump = false;
    input.jumpRequested = false;
});

startButton.addEventListener("click", startGame);
document.querySelector("#restart-button").addEventListener("click", () => resetGame("playing"));

resetGame();
requestAnimationFrame(frame);
