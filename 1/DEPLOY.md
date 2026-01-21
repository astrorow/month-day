# 快速部署指南

## 最简单的方法（推荐新手）

### 步骤 1：创建 GitHub 仓库

1. 访问 https://github.com 并登录
2. 点击右上角的 **"+"** → **"New repository"**
3. 填写信息：
   - **Repository name**: `month-days-game`（或你喜欢的名字）
   - **Description**: `星际大战：判断每个月有多少天 - 教育游戏`
   - 选择 **Public**（公开）
   - **不要**勾选 "Initialize this repository with a README"
4. 点击 **"Create repository"**

### 步骤 2：上传文件

1. 在新建的仓库页面，你会看到 "uploading an existing file" 链接，点击它
2. 将以下所有文件拖拽到上传区域：
   ```
   index.html
   game.js
   style.css
   user-ship.png
   army.png
   BGM.mp4
   README.md
   ```
3. 在页面底部填写提交信息：`Initial commit: 添加游戏文件`
4. 点击 **"Commit changes"**

### 步骤 3：启用 GitHub Pages

1. 在仓库页面，点击顶部的 **"Settings"**（设置）标签
2. 在左侧菜单中找到 **"Pages"**，点击它
3. 在 "Source" 部分：
   - 选择 **"Deploy from a branch"**
   - Branch 选择 **"main"**
   - Folder 选择 **"/ (root)"**
4. 点击 **"Save"** 按钮
5. 等待 1-2 分钟，页面会显示你的网站地址：
   ```
   https://你的用户名.github.io/仓库名/
   ```

### 步骤 4：访问游戏

点击显示的网址，或者直接访问：
```
https://你的用户名.github.io/month-days-game/
```

## 使用 Git 命令行（适合有经验的用户）

如果你已经安装了 Git，可以使用以下命令：

```bash
# 1. 进入项目目录
cd /Users/astro/Desktop/1

# 2. 初始化 Git 仓库
git init

# 3. 添加所有文件
git add .

# 4. 提交
git commit -m "Initial commit: 星际大战月份天数游戏"

# 5. 连接到 GitHub（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/仓库名.git

# 6. 推送到 GitHub
git branch -M main
git push -u origin main
```

然后按照上面的"步骤 3：启用 GitHub Pages"操作即可。

## 更新游戏

如果以后修改了代码，需要更新网站：

### 方法一：通过网页
1. 在 GitHub 仓库页面，点击文件进行编辑
2. 修改后点击 "Commit changes"

### 方法二：通过命令行
```bash
git add .
git commit -m "更新游戏内容"
git push
```

GitHub Pages 会自动更新，通常需要 1-2 分钟。

## 常见问题

**Q: 网站显示 404？**
A: 等待几分钟，GitHub Pages 需要时间部署。确保文件都在根目录，且 `index.html` 命名正确。

**Q: 图片或音乐无法加载？**
A: 检查文件路径是否正确，确保所有资源文件都已上传。

**Q: 如何自定义域名？**
A: 在 Settings → Pages 中可以设置自定义域名。

## 需要帮助？

如果遇到问题，可以：
1. 查看 GitHub Pages 文档：https://docs.github.com/en/pages
2. 检查浏览器控制台是否有错误信息
