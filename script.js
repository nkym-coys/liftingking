const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const floorY = 510;
const playerY = 452;

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("bestScore");
const levelEl = document.getElementById("level");
const speedBar = document.getElementById("speedBar");
const statusEl = document.getElementById("status");

const startOverlay = document.getElementById("startOverlay");
const overOverlay = document.getElementById("gameOverOverlay");

const nicknameInput = document.getElementById("nickname");
const submitScoreBtn = document.getElementById("submitScoreBtn");
const submitMessage = document.getElementById("submitMessage");
const rankingList = document.getElementById("rankingList");
const rankingStatus = document.getElementById("rankingStatus");

// Supabase接続設定
const SUPABASE_URL = "https://afvjgjkexfehirgqvlxp.supabase.co";
const SUPABASE_KEY = "sb_publishable_Je3zbax7bXp9xmi-IcPH1Q_-UkPeiiV";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ユニフォーム
const kits = {
  blue: {
    shirt: "#2877db",
    shorts: "#172b4b",
    socks: "#e8edf0",
    boots: "#202725",
    trim: "#dcecff"
  },
  red: {
    shirt: "#dc4c48",
    shorts: "#272b32",
    socks: "#f0eee6",
    boots: "#202725",
    trim: "#ffe5d9"
  },
  white: {
    shirt: "#e8e8df",
    shorts: "#303a39",
    socks: "#e8e8df",
    boots: "#252b28",
    trim: "#7d8b82"
  },
  black: {
    shirt: "#292f2c",
    shorts: "#202522",
    socks: "#e8eee8",
    boots: "#171c19",
    trim: "#cbd7ce"
  },
  green: {
    shirt: "#32966d",
    shorts: "#1d4034",
    socks: "#e8eee8",
    boots: "#202725",
    trim: "#d9f2df"
  }
};

let selectedKit = "blue";
let state = "menu";

let playerX = W / 2;
let targetX = playerX;

let ball = {
  x: W / 2 + 70,
  y: 160,
  vx: 2.1,
  vy: 2.2,
  r: 15,
  spin: 0
};

let score = 0;
let best = Number(localStorage.getItem("keepyUpBest") || 0);

let particles = [];
let hitFlash = 0;
let shake = 0;
let lastTime = 0;

bestEl.textContent = best;

// ユニフォーム選択
document.querySelectorAll(".kit").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".kit").forEach(b => {
      b.classList.remove("active");
    });

    button.classList.add("active");
    selectedKit = button.dataset.kit;
  });
});

// ゲーム開始
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("retryBtn").addEventListener("click", startGame);

function startGame() {
  state = "playing";
  score = 0;
  particles = [];

  playerX = W / 2;
  targetX = playerX;

  ball = {
    x: W / 2 + 70,
    y: 160,
    vx: 2.1,
    vy: 2.2,
    r: 15,
    spin: 0
  };

  scoreEl.textContent = "0";
  statusEl.textContent = "IN PLAY";

  startOverlay.classList.add("hidden");
  overOverlay.classList.add("hidden");

  lastTime = performance.now();
}

// マウス操作
function movePlayer(e) {
  const rect = canvas.getBoundingClientRect();

  const mouseX =
    (e.clientX - rect.left) * (W / rect.width);

  if (state === "playing") {
    targetX = clamp(mouseX, 55, W - 55);
  }
}

canvas.addEventListener("pointermove", movePlayer);
canvas.addEventListener("pointerdown", movePlayer);

// ゲームオーバー
function endGame() {
  if (state !== "playing") return;

  state = "over";
  statusEl.textContent = "FULL TIME";

  document.getElementById("finalScore").textContent = score;

  const message = document.getElementById("recordMessage");

  if (score > best) {
    best = score;
    localStorage.setItem("keepyUpBest", best);
    bestEl.textContent = best;
    message.textContent = "★ NEW PERSONAL BEST!";
  } else {
    message.textContent = "KEEP PRACTISING.";
  }

  submitMessage.textContent = "";
  submitScoreBtn.disabled = false;
  submitScoreBtn.innerHTML = 'SUBMIT SCORE <span>↗</span>';

  // 前回のニックネームを表示
  nicknameInput.value =
    localStorage.getItem("keepyUpNickname") || "";

  // 0点は登録できない
  if (score <= 0) {
    submitScoreBtn.disabled = true;
    submitMessage.textContent = "GET A SCORE TO ENTER THE RANKING.";
  }

  overOverlay.classList.remove("hidden");

  if (score > 0) {
    nicknameInput.focus();
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// パーティクル
function burst(x, y, amount) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 1
    });
  }
}

// ゲーム更新
function update(dt) {
  if (state !== "playing") return;

  const frame = dt / 16.667;

  const difficulty = 1 + Math.min(score / 65, 1.7);
  const gravity = 0.19 * difficulty;

  playerX += (targetX - playerX) * Math.min(1, 0.22 * frame);
  playerX = clamp(playerX, 55, W - 55);

  ball.vy += gravity * frame;
  ball.x += ball.vx * frame;
  ball.y += ball.vy * frame;

  ball.spin += ball.vx * 0.035 * frame;

  // 左右の壁
  if (ball.x - ball.r < 16) {
    ball.x = 16 + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.96;
    burst(ball.x, ball.y, 4);
  }

  if (ball.x + ball.r > W - 16) {
    ball.x = W - 16 - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.96;
    burst(ball.x, ball.y, 4);
  }

  // 頭の位置
  const headX = playerX + 2;
  const headY = playerY - 72;

  const dx = ball.x - headX;
  const dy = ball.y - headY;

  const hitRadiusX = 25 + ball.r * 0.45;
  const hitRadiusY = 19 + ball.r * 0.45;

  // ヘディング判定
  if (
    ball.vy > 0 &&
    Math.abs(dx) < hitRadiusX &&
    Math.abs(dy) < hitRadiusY
  ) {
    const offset = clamp(dx / hitRadiusX, -1, 1);

    ball.y = headY - hitRadiusY;

    // 現在のバウンド設定を維持
    ball.vy = -(8.5 + Math.min(score * 0.035, 3.5));

    ball.vx += offset * 3.25;
    ball.vx = clamp(ball.vx, -7.5, 7.5);

const currentLevel = 1 + Math.floor(score / 10);

if (currentLevel >= 4) {
  // レベルが上がるほど特殊バウンドの確率が上昇
  const chance = Math.min(
    0.30 + (currentLevel - 4) * 0.05,
    0.85
  );

  if (Math.random() < chance) {
    const direction = Math.random() < 0.5 ? -1 : 1;

    // レベル9以降も徐々に強くなる
    const power = 1.3 + (currentLevel - 4) * 0.3;

    ball.vx += direction * power;
  }

  // 横方向の速度制限もレベルに応じて上昇
  const maxSpeed = Math.min(
    8.5 + (currentLevel - 4) * 0.4,
    14
  );

  ball.vx = clamp(ball.vx, -maxSpeed, maxSpeed);
}


    
    if (Math.abs(offset) < 0.22) {
      ball.vx *= 0.72;
    }

    score++;
    scoreEl.textContent = score;

    hitFlash = 1;
    shake = 3;

    burst(ball.x, ball.y + 8, 9);

    statusEl.textContent = "NICE HEADER";
  }

  // レベル表示
  const level = 1 + Math.floor(score / 10);

  levelEl.textContent =
    `LEVEL ${String(level).padStart(2, "0")}`;

  speedBar.style.width =
    `${Math.min(100, 8 + score * 1.35)}%`;

  // 床に落ちたら終了
  if (ball.y + ball.r >= floorY) {
    ball.y = floorY - ball.r;
    endGame();
  }

  hitFlash = Math.max(0, hitFlash - 0.07 * frame);
  shake = Math.max(0, shake - 0.35 * frame);

  particles.forEach(p => {
    p.x += p.vx * frame;
    p.y += p.vy * frame;
    p.vy += 0.12 * frame;
    p.life -= 0.035 * frame;
  });

  particles = particles.filter(p => p.life > 0);
}

// 背景
function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);

  gradient.addColorStop(0, "#294637");
  gradient.addColorStop(1, "#1c3328");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 9; i++) {
    ctx.fillStyle =
      i % 2 === 0
        ? "rgba(220,239,219,.025)"
        : "rgba(0,0,0,.025)";

    ctx.fillRect(18 + i * 108, 18, 108, H - 36);
  }

  ctx.strokeStyle = "rgba(220,238,220,.24)";
  ctx.lineWidth = 2;
  ctx.strokeRect(17, 17, W - 34, H - 34);

  ctx.beginPath();
  ctx.moveTo(W / 2, 18);
  ctx.lineTo(W / 2, H - 18);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 75, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#d4f36a";
  ctx.fillRect(14, 17, 5, H - 34);
  ctx.fillRect(W - 19, 17, 5, H - 34);

  ctx.fillStyle = "#17271f";
  ctx.fillRect(18, floorY, W - 36, H - floorY);

  ctx.strokeStyle = "rgba(212,243,106,.5)";
  ctx.beginPath();
  ctx.moveTo(18, floorY);
  ctx.lineTo(W - 18, floorY);
  ctx.stroke();

  ctx.fillStyle = "rgba(220,238,220,.45)";
  ctx.font = "700 11px sans-serif";
  ctx.fillText("KEEP IT UP", 30, 42);

  ctx.textAlign = "right";
  ctx.fillText("NO DROP ZONE", W - 30, 42);
  ctx.textAlign = "left";
}

// キャラクター
function drawPlayer(x) {
  const c = kits[selectedKit];
  const bob = hitFlash > 0.1 ? -2 : 0;

  const hx = x + 2;
  const hy = playerY - 72 + bob;

  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.beginPath();
  ctx.ellipse(x, playerY + 4, 37, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 足
  ctx.strokeStyle = c.socks;
  ctx.lineWidth = 10;

  ctx.beginPath();
  ctx.moveTo(x - 8, playerY - 27);
  ctx.lineTo(x - 13, playerY - 4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 9, playerY - 27);
  ctx.lineTo(x + 15, playerY - 4);
  ctx.stroke();

  // スパイク
  ctx.strokeStyle = c.boots;
  ctx.lineWidth = 8;

  ctx.beginPath();
  ctx.moveTo(x - 13, playerY - 4);
  ctx.lineTo(x - 24, playerY - 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 15, playerY - 4);
  ctx.lineTo(x + 25, playerY - 2);
  ctx.stroke();

  // パンツ
  ctx.fillStyle = c.shorts;
  ctx.beginPath();
  ctx.moveTo(x - 16, playerY - 54);
  ctx.lineTo(x + 16, playerY - 54);
  ctx.lineTo(x + 15, playerY - 28);
  ctx.lineTo(x + 2, playerY - 25);
  ctx.lineTo(x - 15, playerY - 28);
  ctx.closePath();
  ctx.fill();

  // ユニフォーム
  ctx.fillStyle = c.shirt;
  ctx.beginPath();
  ctx.moveTo(x - 15, playerY - 99 + bob);
  ctx.lineTo(x + 12, playerY - 99 + bob);
  ctx.lineTo(x + 18, playerY - 58);
  ctx.lineTo(x - 17, playerY - 58);
  ctx.closePath();
  ctx.fill();

  // シャツのライン
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 11, playerY - 94 + bob);
  ctx.lineTo(x - 11, playerY - 63);
  ctx.stroke();

  // 背番号
  ctx.fillStyle = c.trim;
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("10", x + 2, playerY - 73 + bob);

  // 腕
  ctx.strokeStyle = "#d9ad8c";
  ctx.lineWidth = 7;

  ctx.beginPath();
  ctx.moveTo(x - 13, playerY - 91 + bob);
  ctx.lineTo(x - 22, playerY - 76 + bob);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 11, playerY - 91 + bob);
  ctx.lineTo(x + 20, playerY - 78 + bob);
  ctx.stroke();

  // 首
  ctx.fillStyle = "#d9ad8c";
  ctx.fillRect(x - 3, playerY - 108 + bob, 10, 12);

  // 頭
  ctx.beginPath();
  ctx.ellipse(hx, hy, 14, 17, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // 髪
  ctx.fillStyle = "#302820";
  ctx.beginPath();
  ctx.moveTo(hx - 13, hy - 5);
  ctx.quadraticCurveTo(hx - 8, hy - 21, hx + 5, hy - 17);
  ctx.quadraticCurveTo(hx + 17, hy - 13, hx + 13, hy - 3);
  ctx.lineTo(hx + 7, hy - 7);
  ctx.lineTo(hx - 2, hy - 8);
  ctx.closePath();
  ctx.fill();

  // 顔
  ctx.fillStyle = "#d9ad8c";
  ctx.beginPath();
  ctx.moveTo(hx + 12, hy - 1);
  ctx.lineTo(hx + 18, hy + 2);
  ctx.lineTo(hx + 12, hy + 5);
  ctx.fill();

  ctx.fillStyle = "#1b211e";
  ctx.beginPath();
  ctx.arc(hx + 8, hy - 4, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 襟
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 4, playerY - 98 + bob);
  ctx.lineTo(x + 1, playerY - 91 + bob);
  ctx.lineTo(x + 6, playerY - 98 + bob);
  ctx.stroke();
}

// ボール
function drawBall() {
  const shadowScale = clamp(
    1 - (floorY - ball.y) / 600,
    0.28,
    0.9
  );

  ctx.fillStyle = `rgba(0,0,0,${0.23 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(
    ball.x,
    floorY - 2,
    13 * shadowScale,
    4 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin);

  ctx.fillStyle = "#f3f3e9";
  ctx.strokeStyle = "#18221d";
  ctx.lineWidth = 1.6;

  ctx.beginPath();
  ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#25332b";
  ctx.beginPath();

  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
    const px = Math.cos(a) * 6.3;
    const py = Math.sin(a) * 6.3;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5;

    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
    ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
    ctx.stroke();
  }

  ctx.restore();
}

// 全体描画
function draw() {
  ctx.save();

  if (shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * shake,
      (Math.random() - 0.5) * shake
    );
  }

  drawBackground();
  drawPlayer(playerX);
  drawBall();

  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = "#d4f36a";

    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  if (hitFlash > 0) {
    ctx.strokeStyle = `rgba(212,243,106,${hitFlash * 0.65})`;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(
      ball.x,
      ball.y,
      ball.r + 7 + hitFlash * 7,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.restore();
}

// オンラインランキング取得
async function loadRanking() {
  rankingStatus.textContent = "LOADING RANKING...";

  const { data, error } = await db
    .from("leaderboard")
    .select("nickname, score")
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(10);

  if (error) {
    console.error("Ranking error:", error);
    rankingStatus.textContent = "RANKING COULD NOT BE LOADED.";
    return;
  }

  rankingList.replaceChildren();

  if (!data || data.length === 0) {
    rankingStatus.textContent = "NO SCORES YET. BE THE FIRST!";
    return;
  }

  rankingStatus.textContent = "TOP 10 PLAYERS";

  data.forEach((entry, index) => {
    const item = document.createElement("li");
    item.className = "ranking-item";

    const rank = document.createElement("span");
    rank.className = "rank-number";
    rank.textContent = String(index + 1).padStart(2, "0");

    const name = document.createElement("span");
    name.className = "rank-name";
    name.textContent = entry.nickname;

    const points = document.createElement("span");
    points.className = "rank-score";
    points.textContent = entry.score;

    item.append(rank, name, points);
    rankingList.appendChild(item);
  });
}

// スコア登録
async function submitScore() {
  const nickname = nicknameInput.value.trim();

  if (!nickname) {
    submitMessage.textContent = "PLEASE ENTER YOUR NICKNAME.";
    nicknameInput.focus();
    return;
  }

  if (nickname.length > 16) {
    submitMessage.textContent = "MAXIMUM 16 CHARACTERS.";
    return;
  }

  if (score <= 0) {
    submitMessage.textContent = "SCORE MUST BE ABOVE ZERO.";
    return;
  }

  submitScoreBtn.disabled = true;
  submitScoreBtn.textContent = "SUBMITTING...";
  submitMessage.textContent = "SENDING YOUR SCORE...";

  const { data, error } = await db
    .from("leaderboard")
    .insert({
      nickname: nickname,
      score: score
    })
    .select("id")
    .single();

  if (error) {
    console.error("Submit error:", error);

    submitMessage.textContent =
      "FAILED TO SUBMIT. PLEASE TRY AGAIN.";

    submitScoreBtn.disabled = false;
    submitScoreBtn.innerHTML = 'SUBMIT SCORE <span>↗</span>';
    return;
  }

  localStorage.setItem("keepyUpNickname", nickname);

  // 自分より高いスコアの人数を取得
  const { count, error: rankError } = await db
    .from("leaderboard")
    .select("id", { count: "exact", head: true })
    .gt("score", score);

  if (rankError) {
    submitMessage.textContent = "SCORE SUBMITTED SUCCESSFULLY!";
  } else {
    submitMessage.textContent =
      `SCORE REGISTERED! YOUR RANK: #${count + 1}`;
  }

  submitScoreBtn.textContent = "SUBMITTED ✓";

  await loadRanking();
}

// 登録ボタン
submitScoreBtn.addEventListener("click", submitScore);

// Enterキーでも登録
nicknameInput.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    submitScore();
  }
});

// ランキング再読み込み
document
  .getElementById("refreshRankingBtn")
  .addEventListener("click", loadRanking);

// 初回ランキング読み込み
loadRanking();

// メインループ
function loop(now) {
  const dt = Math.min(34, now - (lastTime || now));

  lastTime = now;

  update(dt || 16.667);
  draw();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
