# Tetris 99 Web 安装指南

## ✅ 安装完成！

恭喜！Tetris 99 Web 项目已经成功安装并可以运行了。

## 🚀 项目状态

### 后端服务器
- **状态**: ✅ 运行中
- **地址**: http://localhost:3000
- **健康检查**: http://localhost:3000/health

### 前端应用
- **状态**: ✅ 运行中
- **地址**: http://localhost:5173

## 📁 项目结构

```
tetris-99-web/
├── client/                    # 前端React应用
│   ├── src/
│   │   ├── components/       # React组件
│   │   ├── game/            # Phaser游戏代码
│   │   └── ...
│   └── package.json         # 前端依赖
├── server/                   # 后端Node.js服务器
│   ├── src/
│   │   ├── server.js        # 服务器入口
│   │   └── ...
│   └── package.json         # 后端依赖
└── package.json             # 根项目配置
```

## 🛠️ 可用命令

### 在项目根目录运行：

```bash
# 安装所有依赖（如果重新安装）
npm run install:all

# 启动开发模式（前端 + 后端）
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start

# 代码格式化
npm run format
```

### 单独运行：

```bash
# 前端开发
cd client && npm run dev

# 后端开发
cd server && npm run dev
```

## 🎮 测试游戏

1. 打开浏览器访问: http://localhost:5173
2. 你应该能看到 Tetris 99 Web Edition 的界面
3. 游戏会自动连接到后端服务器 (http://localhost:3000)

## 🔧 技术栈

### 前端
- React 18 + TypeScript
- Vite (构建工具)
- Phaser 3 (游戏引擎)
- Socket.IO Client (网络通信)

### 后端
- Node.js + Express
- Socket.IO Server
- CORS (跨域支持)

## 📝 下一步开发

### 1. 完善游戏功能
- 实现俄罗斯方块核心逻辑
- 添加游戏场景和UI
- 实现多人对战系统

### 2. 扩展功能
- 玩家认证系统
- 房间管理系统
- 排行榜和统计

### 3. 优化和部署
- 性能优化
- 错误处理
- 生产环境部署

## 🐛 故障排除

### 常见问题

1. **端口冲突**
   - 前端: 默认 5173，可在 `client/vite.config.ts` 修改
   - 后端: 默认 3000，可在 `.env` 文件修改

2. **依赖安装失败**
   ```bash
   # 清除缓存并重新安装
   cd client && rm -rf node_modules package-lock.json && npm install
   cd ../server && rm -rf node_modules package-lock.json && npm install
   ```

3. **服务器连接失败**
   - 检查后端服务器是否运行: `curl http://localhost:3000/health`
   - 检查前端环境变量: `client/.env`

## 📚 文档

- [开发指南](docs/development.md) - 详细开发说明
- [架构设计](docs/architecture.md) - 系统架构说明

## 🎉 开始开发！

现在你可以开始开发 Tetris 99 游戏了。建议从以下文件开始：

1. `client/src/game/scenes/MainMenuScene.ts` - 主菜单场景
2. `client/src/game/systems/GameManager.ts` - 游戏管理器
3. `server/src/server.js` - 服务器逻辑

祝你开发愉快！ 🎮