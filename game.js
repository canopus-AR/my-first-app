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
    { x: 1030, width: 48 },
    { x: 1300, width: 48 },
    { x: 1775, width: 48 },
    { x: 2135, width: 48 },
    { x: 2670, width: 48 },
    { x: 2850, width: 48 },
    { x: 3350, width: 48 },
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
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#080d2d");
    sky.addColorStop(0.55, "#18265b");
    sky.addColorStop(1, "#75538f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (let i = 0; i < 38; i += 1) {
        const x = (i * 97 + 43 - cameraX * 0.08) % (WIDTH + 40);
        const y = 24 + ((i * 67) % 270);
        ctx.fillStyle = i % 5 === 0 ? "rgba(105, 240, 199, 0.85)" : "rgba(255, 255, 255, 0.72)";
        ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1.5, i % 5 === 0 ? 2 : 1.5);
    }

    ctx.fillStyle = "rgba(178, 224, 255, 0.16)";
    ctx.beginPath();
    ctx.arc(790, 105, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d7edff";
    ctx.beginPath();
    ctx.arc(790, 105, 37, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(116, 150, 203, 0.22)";
    ctx.beginPath();
    ctx.arc(778, 96, 7, 0, Math.PI * 2);
    ctx.arc(806, 116, 5, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i += 1) {
        const cloudWorldX = i * 390 + 80;
        const x = ((cloudWorldX - cameraX * 0.22) % (WIDTH + 230) + WIDTH + 230) % (WIDTH + 230) - 100;
        const y = 85 + (i % 3) * 55;
        drawCloud(x, y, 0.75 + (i % 2) * 0.25);
    }
}

function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(137, 174, 220, 0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 9, 39, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(-18, 3, 18, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(2, -3, 22, 21, 0, 0, Math.PI * 2);
    ctx.ellipse(23, 5, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawLandscape() {
    const offset = cameraX * 0.12;
    ctx.fillStyle = "#263d78";
    ctx.beginPath();
    ctx.moveTo(0, 365);
    for (let x = -100; x <= WIDTH + 100; x += 150) {
        const pointX = x - (offset % 150);
        ctx.quadraticCurveTo(pointX + 75, 285 + Math.sin(x) * 15, pointX + 150, 365);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#172a5a";
    ctx.beginPath();
    ctx.moveTo(0, 407);
    for (let x = -90; x <= WIDTH + 100; x += 190) {
        const pointX = x - ((cameraX * 0.22) % 190);
        ctx.quadraticCurveTo(pointX + 95, 335, pointX + 190, 407);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();
}

function drawPlatforms() {
    for (const platform of platforms) {
        ctx.fillStyle = platform.y === GROUND_Y ? "#18264f" : "#223268";
        ctx.fillRect(platform.x, platform.y, platform.width, HEIGHT - platform.y + 100);
        ctx.shadowColor = "#69f0c7";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#69f0c7";
        ctx.fillRect(platform.x, platform.y, platform.width, 11);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#c3fff0";
        ctx.fillRect(platform.x, platform.y, platform.width, 3);
        ctx.fillStyle = "rgba(105, 240, 199, 0.10)";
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
        ctx.shadowColor = "#67d7ff";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "rgba(103, 215, 255, 0.20)";
        ctx.beginPath();
        ctx.arc(coin.x, coin.y + bob, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#67d7ff";
        ctx.beginPath();
        ctx.arc(coin.x, coin.y + bob, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#d7f7ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(coin.x, coin.y + bob, 6, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawSpikes() {
    for (const spike of spikes) {
        ctx.shadowColor = "#ff4f88";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#c93668";
        ctx.beginPath();
        ctx.moveTo(spike.x, GROUND_Y);
        ctx.lineTo(spike.x + spike.width / 2, GROUND_Y - 22);
        ctx.lineTo(spike.x + spike.width, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ff86ae";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(spike.x + spike.width / 2, GROUND_Y - 18);
        ctx.lineTo(spike.x + spike.width, GROUND_Y);
        ctx.stroke();
    }
}

function drawGoal() {
    const x = WORLD_WIDTH - 125;
    ctx.shadowColor = "#69f0c7";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#d4fff4";
    ctx.fillRect(x, 310, 5, 140);
    ctx.fillStyle = "#69f0c7";
    ctx.beginPath();
    ctx.moveTo(x + 5, 312);
    ctx.lineTo(x + 63, 330);
    ctx.lineTo(x + 5, 348);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(105, 240, 199, 0.25)";
    ctx.beginPath();
    ctx.ellipse(x + 3, GROUND_Y + 2, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer() {
    if (invulnerableTime > 0 && Math.floor(invulnerableTime * 12) % 2 === 0) return;
    const worldX = player.x;
    const worldY = player.y;
    const bounce = player.grounded ? Math.sin(elapsed * 12) * (Math.abs(player.vx) > 0 ? 2 : 0) : 0;

    ctx.fillStyle = "rgba(105, 240, 199, 0.14)";
    ctx.beginPath();
    ctx.ellipse(worldX + PLAYER_WIDTH / 2, worldY + PLAYER_HEIGHT + 3, 19 * PLAYER_SCALE, 5 * PLAYER_SCALE, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(worldX, worldY);
    ctx.scale(PLAYER_SCALE, PLAYER_SCALE);
    const x = 0;
    const y = 0;

    ctx.shadowColor = "#69f0c7";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#263a78";
    roundedRect(x + 4, y + 15 + bounce, 27, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#9dc7dd";
    roundedRect(x + 7, y + bounce, 23, 24, 9);
    ctx.fill();
    ctx.fillStyle = "#11192f";
    roundedRect(x + 5, y - 2 + bounce, 27, 9, 5);
    ctx.fill();
    ctx.fillStyle = "#69f0c7";
    ctx.beginPath();
    ctx.arc(x + (player.facing > 0 ? 23 : 14), y + 10 + bounce, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0b1125";
    ctx.beginPath();
    ctx.arc(x + (player.facing > 0 ? 24 : 13), y + 10 + bounce, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#69f0c7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 19 + bounce);
    ctx.lineTo(x + 27, y + 19 + bounce);
    ctx.stroke();
    ctx.fillStyle = "#9dc7dd";
    ctx.fillRect(x + 3, y + 25 + bounce, 5, 8);
    ctx.fillRect(x + 27, y + 25 + bounce, 5, 8);
    ctx.restore();
}

function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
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
