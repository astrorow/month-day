const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI elements
const questionEl = document.getElementById("question");
const timeEl = document.getElementById("time");
const scoreEl = document.getElementById("score");
const restartBtn = document.getElementById("restartBtn");

// Game constants
const TANK_WIDTH = 90;
const TANK_HEIGHT = 40;
// 提高飞船水平移动速度，手感更明显
const TANK_SPEED = 8;
const BULLET_SPEED = 7;
// 敌机尺寸约为玩家战舰的一半
const ENEMY_WIDTH = 45;
const ENEMY_HEIGHT = 20;
const ENEMY_SPEED = 1.5; // 减慢敌舰下落速度
const GAME_DURATION = 30; // seconds，改为30秒
const COUNTDOWN_DURATION = 3; // 开始倒计时3秒

// Game state
let tank;
let bullets = [];
let enemies = [];
let explosions = [];
let stars = [];
let keys = {};
let score = 0;
let remainingTime = GAME_DURATION;
let lastTimestamp = 0;
let gameRunning = false;
let currentYear = 2020;
let currentMonth = 2;
let messageText = ""; // 提示消息
let messageTimer = 0; // 提示消息显示时间
let countdownTimer = COUNTDOWN_DURATION; // 开始倒计时
let countdownText = ""; // 倒计时显示文字
let isCountdown = true; // 是否在倒计时阶段
let gameOverMessage = ""; // 游戏结束消息（用于绘制结算画面）
let gameStartTime = 0; // 游戏实际开始时间（倒计时结束后）
let hasShownCenturyFebruary = false; // 是否已经显示过整百年2月
const userShipImg = new Image();
userShipImg.src = "user-ship.png";
let userShipLoaded = false;
userShipImg.onload = () => {
  userShipLoaded = true;
};

// 背景音乐系统
let bgmAudio = null;
let bgmInitialized = false;

function initBGM() {
  if (!bgmInitialized) {
    bgmAudio = new Audio("BGM.mp4");
    bgmAudio.loop = true; // 循环播放
    bgmAudio.volume = 0.5; // 设置音量（0-1），避免太大声
    bgmInitialized = true;
  }
}

function playBGM() {
  if (!bgmAudio) {
    initBGM();
  }
  if (bgmAudio) {
    bgmAudio.play().catch(e => {
      // 如果自动播放被阻止，会在用户交互后自动播放
      console.log("背景音乐播放被阻止，将在用户交互后播放");
    });
  }
}

function stopBGM() {
  if (bgmAudio) {
    bgmAudio.pause();
    bgmAudio.currentTime = 0; // 重置到开头
  }
}

// 音效系统 - 使用 Web Audio API 动态生成音效
let audioContext = null;
let audioInitialized = false;

function initAudio() {
  // 延迟初始化，等待用户交互
  // 现代浏览器要求用户交互后才能播放音频
}

function ensureAudioContext() {
  if (!audioContext && !audioInitialized) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioInitialized = true;
    } catch (e) {
      console.warn("Web Audio API 不支持，音效将被禁用");
      audioInitialized = true; // 标记为已尝试，避免重复尝试
    }
  }
  // 如果音频上下文被暂停（某些浏览器需要），尝试恢复
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
  // 用户交互后，尝试播放背景音乐（如果游戏正在运行）
  if (gameRunning && bgmAudio && bgmAudio.paused) {
    playBGM();
  }
}

function playSound(type) {
  ensureAudioContext();
  if (!audioContext) return;
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  switch (type) {
    case "shoot":
      // 发射炮弹：短促的高频"咻"声
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
      
    case "hitCorrect":
      // 打中正确：愉快的上升音调"叮"声
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.15);
      oscillator.frequency.exponentialRampToValueAtTime(1000, audioContext.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.2, audioContext.currentTime + 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
      break;
      
    case "hitWrong":
      // 打中错误：低沉的下降音调"砰"声
      oscillator.type = "sawtooth";
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.2);
      break;
  }
}
const enemyImg = new Image();
enemyImg.src = "army.png";
let enemyImgLoaded = false;
enemyImg.onload = () => {
  enemyImgLoaded = true;
};

class Tank {
  constructor() {
    this.width = TANK_WIDTH;
    this.height = TANK_HEIGHT;
    this.x = (canvas.width - this.width) / 2;
    // 稍微离地面高一点，让飞船看起来不那么“贴地”
    this.y = canvas.height - this.height - 20;
    this.colorHull = "#38bdf8";
    this.colorEngine = "#f97316";
    this.colorLight = "#e0f2fe";
  }

  move(delta) {
    // 确保 delta 有合理的最小值，避免第一次调用时速度为 0
    const safeDelta = delta > 0 ? delta : 0.016;
    const speed = TANK_SPEED * safeDelta * 60;
    // 检查多种可能的键值，确保在不同浏览器中都能工作
    if (keys["ArrowLeft"] || keys["a"] || keys["A"] || keys["left"] || keys["Left"]) {
      this.x -= speed;
    }
    if (keys["ArrowRight"] || keys["d"] || keys["D"] || keys["right"] || keys["Right"]) {
      this.x += speed;
    }
    this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
  }

  draw() {
    // draw user ship texture if loaded, otherwise fallback to vector ship
    if (userShipLoaded) {
      // 稍微拉高一点纵向比例，让飞船不那么扁
      const drawWidth = this.width * 1.1;
      const drawHeight = this.height * 2.2;
      const drawX = this.x + this.width / 2 - drawWidth / 2;
      const drawY = this.y + this.height / 2 - drawHeight / 2;
      ctx.drawImage(userShipImg, drawX, drawY, drawWidth, drawHeight);
    } else {
      // fallback: simple starfighter
      ctx.fillStyle = this.colorHull;
      ctx.beginPath();
      ctx.moveTo(this.x + this.width / 2, this.y - 8);
      ctx.lineTo(this.x + this.width, this.y + this.height);
      ctx.lineTo(this.x, this.y + this.height);
      ctx.closePath();
      ctx.fill();
    }

    // question label near the ship (right-upper)
    const labelText = `${currentYear}年${currentMonth}月`;
    ctx.font = "14px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "left";
    const paddingX = 8;
    const paddingY = 6;
    const textWidth = ctx.measureText(labelText).width;
    const boxX = this.x + this.width + 18;
    const boxY = this.y - 10;
    const boxWidth = textWidth + paddingX * 2;
    const boxHeight = 22;

    ctx.fillStyle = "rgba(15,23,42,0.85)";
    const r = 6;
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + boxWidth - r, boxY);
    ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + r);
    ctx.lineTo(boxX + boxWidth, boxY + boxHeight - r);
    ctx.quadraticCurveTo(
      boxX + boxWidth,
      boxY + boxHeight,
      boxX + boxWidth - r,
      boxY + boxHeight
    );
    ctx.lineTo(boxX + r, boxY + boxHeight);
    ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f9fafb";
    ctx.fillText(labelText, boxX + paddingX, boxY + boxHeight - paddingY);
  }
}

class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 5;
    this.length = 18;
  }

  update(delta) {
    const speed = BULLET_SPEED * delta * 60;
    this.y -= speed;
  }

  draw() {
    // laser core
    const grad = ctx.createLinearGradient(
      this.x,
      this.y - this.length,
      this.x,
      this.y
    );
    grad.addColorStop(0, "#bbf7d0");
    grad.addColorStop(0.4, "#22c55e");
    grad.addColorStop(1, "#16a34a");
    ctx.fillStyle = grad;
    ctx.fillRect(this.x - 2, this.y - this.length, 4, this.length);

    // glow
    ctx.fillStyle = "rgba(74,222,128,0.35)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.y - this.length / 2, 8, this.length / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

class Enemy {
  constructor(x, label) {
    this.x = x;
    this.y = -ENEMY_HEIGHT - Math.random() * 80;
    this.width = ENEMY_WIDTH;
    this.height = ENEMY_HEIGHT;
    this.label = label; // "28天" etc.
  }

  update(delta) {
    const speed = ENEMY_SPEED * delta * 60;
    this.y += speed;
  }

  draw() {
    // draw enemy ship texture (army), fallback to simple rectangle
    if (enemyImgLoaded) {
      const drawWidth = this.width;
      const drawHeight = this.height * 2; // 稍微拉高一点
      const drawX = this.x;
      const drawY = this.y - (drawHeight - this.height) / 2;
      ctx.drawImage(enemyImg, drawX, drawY, drawWidth, drawHeight);
    } else {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    // label box at right-upper of enemy
    const labelText = this.label;
    ctx.font = "14px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "left";
    const paddingX = 6;
    const paddingY = 4;
    const textWidth = ctx.measureText(labelText).width;
    const boxWidth = textWidth + paddingX * 2;
    const boxHeight = 20;
    const boxX = this.x + this.width + 10;
    const boxY = this.y - boxHeight - 4;

    ctx.fillStyle = "rgba(15,23,42,0.9)";
    const r = 5;
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + boxWidth - r, boxY);
    ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + r);
    ctx.lineTo(boxX + boxWidth, boxY + boxHeight - r);
    ctx.quadraticCurveTo(
      boxX + boxWidth,
      boxY + boxHeight,
      boxX + boxWidth - r,
      boxY + boxHeight
    );
    ctx.lineTo(boxX + r, boxY + boxHeight);
    ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e5e7eb";
    ctx.fillText(labelText, boxX + paddingX, boxY + boxHeight - paddingY);
  }
}

class Explosion {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.radius = 4;
    this.maxRadius = 40;
    this.alpha = 1;
  }

  update(delta) {
    this.radius += 120 * delta;
    this.alpha -= 2 * delta;
  }

  draw() {
    if (this.alpha <= 0) return;
    const gradient = ctx.createRadialGradient(
      this.x,
      this.y,
      0,
      this.x,
      this.y,
      this.radius
    );
    gradient.addColorStop(0, `rgba(252, 211, 77, ${this.alpha})`);
    gradient.addColorStop(0.4, `rgba(248, 113, 113, ${this.alpha * 0.9})`);
    gradient.addColorStop(1, `rgba(15, 23, 42, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getDaysInMonth(year, month) {
  if (month === 2) {
    // leap year: divisible by 4 but not 100, or divisible by 400
    const isLeap =
      (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  if ([1, 3, 5, 7, 8, 10, 12].includes(month)) return 31;
  return 30;
}

function randomQuestion() {
  const currentGameTime = Date.now();
  const elapsedSeconds = gameStartTime > 0 ? (currentGameTime - gameStartTime) / 1000 : 0;
  
  // 如果游戏开始后30秒内还没出现过整百年2月，强制生成一个
  if (!hasShownCenturyFebruary && elapsedSeconds < 30 && gameStartTime > 0) {
    // 生成整百年2月（1900, 2000, 2100等）
    const centuryYears = [1900, 2000, 2100];
    currentYear = centuryYears[Math.floor(Math.random() * centuryYears.length)];
    currentMonth = 2;
    hasShownCenturyFebruary = true;
  } else {
    // 提高2月的出现概率
    // 如果30秒内还没出现过整百年2月，提高2月（包括整百年2月）的出现概率
    let februaryProbability = 0.3; // 默认30%的概率是2月
    if (!hasShownCenturyFebruary && elapsedSeconds < 30 && gameStartTime > 0) {
      februaryProbability = 0.6; // 如果还没出现过整百年2月，提高到60%
    }
    
    if (Math.random() < februaryProbability) {
      currentMonth = 2;
      // 如果还没出现过整百年2月，有50%的概率生成整百年2月
      if (!hasShownCenturyFebruary && elapsedSeconds < 30 && gameStartTime > 0 && Math.random() < 0.5) {
        const centuryYears = [1900, 2000, 2100];
        currentYear = centuryYears[Math.floor(Math.random() * centuryYears.length)];
        hasShownCenturyFebruary = true;
      } else {
        // 1900-2100 to增加闰年的多样性
        currentYear = 1900 + Math.floor(Math.random() * 201);
      }
    } else {
      // 其他月份（70%的概率）
      currentYear = 1900 + Math.floor(Math.random() * 201);
      // 随机选择非2月的月份
      const nonFebruaryMonths = [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      currentMonth = nonFebruaryMonths[Math.floor(Math.random() * nonFebruaryMonths.length)];
    }
  }
  
  questionEl.textContent = `${currentYear}年${currentMonth}月有多少天？`;
}

function initStars() {
  stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: 20 + Math.random() * 60,
      size: Math.random() * 2 + 0.5,
      alpha: 0.2 + Math.random() * 0.8
    });
  }
}

function createEnemies() {
  enemies = [];
  const labels = ["28天", "29天", "30天", "31天"];
  const positions = [80, 260, 440, 620];
  for (let i = 0; i < 4; i++) {
    enemies.push(new Enemy(positions[i], labels[i]));
  }
}

function resetGame() {
  tank = new Tank();
  bullets = [];
  enemies = [];
  score = 0;
  remainingTime = GAME_DURATION;
  lastTimestamp = 0;
  messageText = "";
  messageTimer = 0;
  countdownTimer = COUNTDOWN_DURATION; // 重置倒计时
  countdownText = "Ready";
  isCountdown = true; // 开始倒计时阶段
  gameOverMessage = ""; // 清除游戏结束消息
  gameStartTime = 0; // 重置游戏开始时间
  hasShownCenturyFebruary = false; // 重置整百年2月标记
  scoreEl.textContent = score;
  timeEl.textContent = remainingTime;
  gameRunning = true;
  randomQuestion();
  createEnemies();
  // 背景音乐在页面加载时就开始播放
}

function rectCircleColliding(circle, rect) {
  const distX = Math.abs(circle.x - rect.x - rect.width / 2);
  const distY = Math.abs(circle.y - rect.y - rect.height / 2);

  if (distX > rect.width / 2 + circle.radius) return false;
  if (distY > rect.height / 2 + circle.radius) return false;

  if (distX <= rect.width / 2) return true;
  if (distY <= rect.height / 2) return true;

  const dx = distX - rect.width / 2;
  const dy = distY - rect.height / 2;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function rectRectColliding(a, b) {
  return !(
    a.x + a.width < b.x ||
    a.x > b.x + b.width ||
    a.y + a.height < b.y ||
    a.y > b.y + b.height
  );
}

function showMessage(text, duration = 1.5) {
  messageText = text;
  messageTimer = duration;
}

function handleCollisions() {
  const correctDays = getDaysInMonth(currentYear, currentMonth);

  // bullet-enemy
  outer: for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (
        rectCircleColliding(bullet, {
          x: enemy.x,
          y: enemy.y,
          width: enemy.width,
          height: enemy.height
        })
      ) {
        const enemyDays = parseInt(enemy.label, 10); // "28天" -> 28
        bullets.splice(i, 1);
        
        if (enemyDays === correctDays) {
          // 打中正确的敌舰
          score += 10;
          scoreEl.textContent = score;
          
          // 显示正确提示
          showMessage("✓ 正确！+10分", 1.5);
          
          // 播放正确音效
          playSound("hitCorrect");
          
          // 爆炸效果（绿色/金色表示正确）
          explosions.push(
            new Explosion(
              enemy.x + enemy.width / 2,
              enemy.y + enemy.height / 2,
              "#facc15"
            )
          );
          
          // 清除所有敌舰，生成新题目和新敌舰
          enemies = [];
          randomQuestion();
          createEnemies();
        } else {
          // 打中错误的敌舰
          score -= 5;
          scoreEl.textContent = score;
          
          // 显示错误提示
          showMessage("✗ 错误！-5分", 1.5);
          
          // 播放错误音效
          playSound("hitWrong");
          
          // 爆炸效果（红色/蓝色表示错误）
          explosions.push(
            new Explosion(
              enemy.x + enemy.width / 2,
              enemy.y + enemy.height / 2,
              "#ef4444"
            )
          );
          
          // 只移除被击中的敌舰，其他敌舰继续下降
          enemies.splice(j, 1);
        }
        
        break outer;
      }
    }
  }

  // enemy-tank (game over)
  for (const enemy of enemies) {
    if (
      rectRectColliding(
        { x: tank.x, y: tank.y, width: tank.width, height: tank.height },
        { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height }
      )
    ) {
      gameOver("坦克被敌机撞毁，游戏结束！");
      return;
    }
  }

  // enemy left screen bottom: just respawn slightly above
  for (const enemy of enemies) {
    if (enemy.y > canvas.height + 50) {
      enemy.y = -ENEMY_HEIGHT - Math.random() * 100;
    }
  }
}

function getScoreMessage(score) {
  if (score <= 0) {
    return "加油";
  } else if (score > 0 && score < 20) {
    return "棒棒哒";
  } else {
    return "天才";
  }
}

function gameOver(message) {
  gameRunning = false;
  gameOverMessage = message; // 设置游戏结束消息，在 draw 函数中绘制
  // 停止背景音乐
  stopBGM();
}

function update(delta, timestamp) {
  if (!gameRunning) return;

  // 倒计时阶段
  if (isCountdown) {
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    } else {
      const elapsed = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      countdownTimer -= elapsed;
      
      if (countdownTimer > 2) {
        countdownText = "Ready";
      } else if (countdownTimer > 1) {
        countdownText = "Go!";
      } else if (countdownTimer > 0) {
        countdownText = "";
      } else {
        // 倒计时结束，开始游戏
        isCountdown = false;
        countdownTimer = 0;
        countdownText = "";
        lastTimestamp = timestamp; // 重置时间戳，开始计时
        gameStartTime = Date.now(); // 记录游戏实际开始时间
        // 注意：背景音乐已经在页面加载时开始播放
      }
    }
    return; // 倒计时期间不更新游戏逻辑
  }

  // time
  if (lastTimestamp === 0) {
    lastTimestamp = timestamp;
  } else {
    const elapsed = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    remainingTime -= elapsed;
    if (remainingTime <= 0) {
      remainingTime = 0;
      timeEl.textContent = "0";
      gameOver("时间到，游戏结束！");
    } else {
      timeEl.textContent = Math.ceil(remainingTime);
    }
  }

  // 更新提示消息计时器
  if (messageTimer > 0) {
    messageTimer -= delta;
    if (messageTimer <= 0) {
      messageText = "";
    }
  }

  tank.move(delta);

  for (const bullet of bullets) {
    bullet.update(delta);
  }
  bullets = bullets.filter((b) => b.y + b.radius >= 0);

  for (const enemy of enemies) {
    enemy.update(delta);
  }

  for (const exp of explosions) {
    exp.update(delta);
  }
  explosions = explosions.filter((e) => e.alpha > 0 && e.radius < e.maxRadius);

  handleCollisions();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // deep space background
  const spaceGrad = ctx.createRadialGradient(
    canvas.width / 2,
    0,
    80,
    canvas.width / 2,
    canvas.height,
    canvas.height
  );
  spaceGrad.addColorStop(0, "#020617");
  spaceGrad.addColorStop(0.4, "#020617");
  spaceGrad.addColorStop(1, "#000000");
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // moving starfield
  ctx.fillStyle = "#e5e7eb";
  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // floor
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, canvas.height - 30, canvas.width, 30);

  for (const enemy of enemies) {
    enemy.draw();
  }

  for (const bullet of bullets) {
    bullet.draw();
  }

  for (const exp of explosions) {
    exp.draw();
  }

  tank.draw();

  // 绘制倒计时画面
  if (isCountdown && countdownText) {
    // 半透明背景
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 倒计时文字
    const fontSize = countdownText === "Ready" ? 64 : 80;
    const textColor = countdownText === "Ready" ? "#60a5fa" : "#fbbf24";
    
    ctx.fillStyle = textColor;
    ctx.font = `bold ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // 添加发光效果
    ctx.shadowColor = textColor;
    ctx.shadowBlur = 20;
    ctx.fillText(countdownText, canvas.width / 2, canvas.height / 2);
    ctx.shadowBlur = 0;
  }

  // 绘制提示消息（正确/错误）
  if (messageText && messageTimer > 0) {
    const isCorrect = messageText.includes("正确");
    const alpha = Math.min(messageTimer / 0.3, 1); // 淡入淡出效果
    
    // 背景半透明遮罩
    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 * alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 消息背景框
    ctx.fillStyle = isCorrect 
      ? `rgba(34, 197, 94, ${0.9 * alpha})` 
      : `rgba(239, 68, 68, ${0.9 * alpha})`;
    const boxWidth = 300;
    const boxHeight = 80;
    const boxX = (canvas.width - boxWidth) / 2;
    const boxY = canvas.height / 2 - boxHeight / 2;
    
    // 绘制圆角矩形背景
    ctx.beginPath();
    ctx.moveTo(boxX + 10, boxY);
    ctx.lineTo(boxX + boxWidth - 10, boxY);
    ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + 10);
    ctx.lineTo(boxX + boxWidth, boxY + boxHeight - 10);
    ctx.quadraticCurveTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - 10, boxY + boxHeight);
    ctx.lineTo(boxX + 10, boxY + boxHeight);
    ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - 10);
    ctx.lineTo(boxX, boxY + 10);
    ctx.quadraticCurveTo(boxX, boxY, boxX + 10, boxY);
    ctx.closePath();
    ctx.fill();
    
    // 消息文字
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = "bold 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(messageText, canvas.width / 2, canvas.height / 2 + 10);
  }

  // 绘制结算画面（游戏结束时）
  if (gameOverMessage) {
    // 半透明背景
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 显示游戏结束消息
    ctx.fillStyle = "#fee2e2";
    ctx.font = "32px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(gameOverMessage, canvas.width / 2, canvas.height / 2 - 60);

    // 显示最终得分
    ctx.fillStyle = "#e5e7eb";
    ctx.font = "24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`最终得分：${score}`, canvas.width / 2, canvas.height / 2 - 20);

    // 根据分数显示评价
    const scoreMessage = getScoreMessage(score);
    let messageColor = "#e5e7eb";
    if (score <= 0) {
      messageColor = "#fbbf24"; // 黄色
    } else if (score > 0 && score < 20) {
      messageColor = "#34d399"; // 绿色
    } else {
      messageColor = "#fbbf24"; // 金色
    }
    
    ctx.fillStyle = messageColor;
    ctx.font = "bold 36px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(scoreMessage, canvas.width / 2, canvas.height / 2 + 30);
  }
}

function loop(timestamp) {
  // 确保 delta 有合理的最小值，避免第一次调用或异常情况时速度为 0
  const delta = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.1) : 0.016;
  update(delta, timestamp);

  // animate starfield with delta
  const starDelta = delta || 0.016;
  for (const star of stars) {
    star.y += star.speed * starDelta;
    if (star.y > canvas.height) {
      star.y = -4;
      star.x = Math.random() * canvas.width;
      star.speed = 20 + Math.random() * 60;
    }
  }

  draw();
  requestAnimationFrame(loop);
}

// Controls - 改进键盘事件处理，确保在 Safari 中也能工作
document.addEventListener("keydown", (e) => {
  const key = e.key;
  const code = e.code;
  const keyCode = e.keyCode;
  
  // 处理箭头键：同时检查 key、code 和 keyCode
  let isLeft = false;
  let isRight = false;
  
  if (key === "ArrowLeft" || code === "ArrowLeft" || keyCode === 37) {
    isLeft = true;
    keys["ArrowLeft"] = true;
    keys["left"] = true;
  }
  if (key === "ArrowRight" || code === "ArrowRight" || keyCode === 39) {
    isRight = true;
    keys["ArrowRight"] = true;
    keys["right"] = true;
  }
  
  // 处理字母键
  if (["a", "d", "A", "D"].includes(key)) {
    keys[key] = true;
  }
  
  // 处理空格键
  if (key === " " || code === "Space" || keyCode === 32) {
    keys[" "] = true;
    if (gameRunning && !isCountdown) {
      // fire bullet from turret top
      const bx = tank.x + tank.width / 2;
      const by = tank.y - 18;
      bullets.push(new Bullet(bx, by));
      // 播放发射音效
      playSound("shoot");
    }
  }
  
  // 阻止默认行为
  if (isLeft || isRight || [" ", "a", "d", "A", "D"].includes(key)) {
    e.preventDefault();
    e.stopPropagation();
  }
});

document.addEventListener("keyup", (e) => {
  const key = e.key;
  const code = e.code;
  const keyCode = e.keyCode;
  
  // 处理箭头键
  if (key === "ArrowLeft" || code === "ArrowLeft" || keyCode === 37) {
    keys["ArrowLeft"] = false;
    keys["left"] = false;
  }
  if (key === "ArrowRight" || code === "ArrowRight" || keyCode === 39) {
    keys["ArrowRight"] = false;
    keys["right"] = false;
  }
  
  // 处理字母键和空格键
  if (["a", "d", "A", "D"].includes(key)) {
    keys[key] = false;
  }
  if (key === " " || code === "Space" || keyCode === 32) {
    keys[" "] = false;
  }
});

// 确保 canvas 可以获得焦点（Safari 需要）
canvas.addEventListener("click", () => {
  canvas.focus();
  ensureAudioContext(); // 用户点击时初始化音频
});

// 页面加载后自动让 canvas 获得焦点
window.addEventListener("load", () => {
  canvas.focus();
});

// 用户第一次按键时初始化音频（浏览器要求用户交互）
document.addEventListener("keydown", () => {
  ensureAudioContext();
}, { once: true });

restartBtn.addEventListener("click", () => {
  resetGame();
});

// init
initAudio();
initBGM(); // 初始化背景音乐
initStars();
resetGame();
// 页面加载时就开始播放背景音乐
playBGM();
requestAnimationFrame(loop);


