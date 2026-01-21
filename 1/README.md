# 星际大战：判断每个月有多少天

一个帮助孩子学习月份天数的互动游戏，采用星球大战风格设计。

## 游戏说明

- **玩家战舰**：使用 ← → 键或 A D 键控制战舰左右移动，空格键发射激光
- **敌舰**：从上方落下4架敌舰，分别标记"28天"、"29天"、"30天"、"31天"
- **游戏规则**：
  - 战舰上显示当前题目（年月），如"2020年2月"
  - 发射激光击中与当前月份天数相同的敌舰得分，否则扣分
  - 系统会自动判断闰年（2月有28天或29天）
  - 游戏限时30秒
  - 如果敌舰撞到战舰，游戏提前结束

## 文件说明

- `index.html` - 游戏主页面
- `game.js` - 游戏逻辑
- `style.css` - 样式文件
- `user-ship.png` - 玩家战舰图片
- `army.png` - 敌舰图片
- `BGM.mp4` - 背景音乐

## 如何部署到 GitHub Pages

### 方法一：通过 GitHub 网页界面（推荐）

1. **创建 GitHub 仓库**
   - 访问 [GitHub](https://github.com)
   - 点击右上角的 "+" → "New repository"
   - 输入仓库名称（如：`month-days-game`）
   - 选择 Public（公开）
   - 点击 "Create repository"

2. **上传文件**
   - 在仓库页面，点击 "uploading an existing file"
   - 将所有文件拖拽上传：
     - `index.html`
     - `game.js`
     - `style.css`
     - `user-ship.png`
     - `army.png`
     - `BGM.mp4`
   - 点击 "Commit changes"

3. **启用 GitHub Pages**
   - 在仓库页面，点击 "Settings"（设置）
   - 在左侧菜单找到 "Pages"
   - 在 "Source" 下选择 "Deploy from a branch"
   - 选择 "main" 分支和 "/ (root)" 文件夹
   - 点击 "Save"
   - 等待几分钟，GitHub 会生成一个网址，格式如：`https://你的用户名.github.io/仓库名/`

### 方法二：使用 Git 命令行

1. **初始化 Git 仓库**
   ```bash
   cd /Users/astro/Desktop/1
   git init
   git add .
   git commit -m "Initial commit: 星际大战月份天数游戏"
   ```

2. **连接到 GitHub**
   ```bash
   git remote add origin https://github.com/你的用户名/仓库名.git
   git branch -M main
   git push -u origin main
   ```

3. **启用 GitHub Pages**（同方法一的第3步）

## 访问游戏

部署完成后，你的游戏可以通过以下网址访问：
- `https://你的用户名.github.io/仓库名/`

例如：`https://username.github.io/month-days-game/`

## 注意事项

- 确保所有文件都在仓库的根目录下
- `index.html` 必须命名为 `index.html`（GitHub Pages 默认首页）
- 如果修改了代码，需要重新提交并推送到 GitHub
- GitHub Pages 更新可能需要几分钟时间

## 技术栈

- HTML5 Canvas
- JavaScript (ES6+)
- Web Audio API
- CSS3

## 许可证

本项目仅供学习和教育使用。
