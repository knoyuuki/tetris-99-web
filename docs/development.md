# Tetris 99 Web 开发指南

## 项目概述

Tetris 99 Web Edition 是一个基于Web的99人俄罗斯方块对战游戏，使用现代Web技术栈实现。

## 技术栈

### 前端
- **React 18** + **TypeScript**: UI组件开发
- **Vite**: 构建工具和开发服务器
- **Phaser 3**: 2D游戏引擎
- **Socket.IO Client**: 实时网络通信
- **Zustand**: 状态管理
- **ESLint** + **Prettier**: 代码质量和格式化

### 后端
- **Node.js** + **TypeScript**: 服务器运行时
- **Express**: Web框架
- **Socket.IO**: 实时通信服务器
- **Redis**: 数据缓存和状态存储
- **Winston**: 日志系统

### 开发工具
- **Docker**: 容器化部署
- **Git**: 版本控制
- **Husky**: Git钩子
- **Concurrently**: 并行运行命令

## 项目结构

```
tetris-99-web/
├── client/                    # 前端应用
│   ├── src/
│   │   ├── components/       # React组件
│   │   ├── game/            # 游戏相关代码
│   │   │   ├── scenes/      # Phaser游戏场景
│   │   │   ├── entities/    # 游戏实体
│   │   │   ├── systems/     # 游戏系统
│   │   │   └── config/      # 游戏配置
│   │   ├── hooks/           # React自定义钩子
│   │   ├── store/           # 状态管理
│   │   ├── utils/           # 工具函数
│   │   ├── types/           # TypeScript类型定义
│   │   └── assets/          # 静态资源
│   └── public/              # 公共资源
├── server/                   # 后端服务器
│   ├── src/
│   │   ├── core/            # 核心服务器逻辑
│   │   ├── game/            # 游戏逻辑
│   │   ├── rooms/           # 房间管理系统
│   │   ├── matchmaking/     # 匹配系统
│   │   ├── services/        # 业务服务
│   │   ├── models/          # 数据模型
│   │   ├── middleware/      # 中间件
│   │   └── utils/           # 工具函数
│   └── dist/                # 编译输出
├── shared/                   # 共享代码
│   ├── types/               # 共享类型定义
│   └── constants/           # 共享常量
├── docs/                    # 项目文档
├── scripts/                 # 开发脚本
└── docker/                  # Docker配置
```

## 快速开始

### 环境要求
- Node.js 18+
- npm 8+
- Redis 6+ (可选，开发时可以使用内存模拟)

### 安装依赖

```bash
# 安装所有依赖（前端 + 后端）
npm run install:all

# 或分别安装
npm run install:client
npm run install:server
```

### 开发模式

```bash
# 同时启动前端和后端开发服务器
npm run dev

# 或分别启动
npm run dev:client    # 前端开发服务器 (http://localhost:5173)
npm run dev:server    # 后端开发服务器 (http://localhost:3000)
```

### 构建生产版本

```bash
# 构建所有项目
npm run build

# 或分别构建
npm run build:client
npm run build:server
```

### 启动生产服务器

```bash
npm start
```

## 开发指南

### 前端开发

#### 游戏场景开发
游戏场景位于 `client/src/game/scenes/` 目录：

1. **BootScene**: 游戏启动场景，负责资源加载
2. **MainMenuScene**: 主菜单场景
3. **GameScene**: 主游戏场景
4. **LobbyScene**: 房间等待场景

创建新场景：
```typescript
import Phaser from 'phaser';

export class NewScene extends Phaser.Scene {
  constructor() {
    super({ key: 'NewScene' });
  }

  preload() {
    // 加载资源
  }

  create() {
    // 初始化场景
  }

  update() {
    // 更新逻辑
  }
}
```

#### 游戏系统
游戏系统位于 `client/src/game/systems/` 目录：

- **GameManager**: 游戏管理器，处理网络通信和游戏状态
- **TetrisGame**: 俄罗斯方块游戏逻辑
- **AttackSystem**: 攻击系统
- **TargetSystem**: 目标选择系统

#### React组件
React组件位于 `client/src/components/` 目录：

- **GameContainer**: 游戏容器组件，集成Phaser游戏
- **Lobby**: 房间等待界面
- **Leaderboard**: 排行榜组件
- **Chat**: 聊天组件

### 后端开发

#### 服务器架构
后端采用模块化设计：

1. **GameServer**: 游戏服务器核心，管理连接和房间
2. **GameRoom**: 游戏房间，处理游戏逻辑
3. **Matchmaker**: 匹配系统，管理玩家匹配
4. **Player**: 玩家模型，管理玩家状态

#### 事件系统
使用Socket.IO进行实时通信，事件定义在 `shared/types/events.ts`：

- **客户端到服务器**: `GameEvents`
- **服务器到客户端**: `ServerEvents`

#### 数据模型
数据模型位于 `server/src/models/` 目录：

- **Player**: 玩家数据模型
- **Room**: 房间数据模型
- **GameState**: 游戏状态模型

### 网络通信

#### 连接流程
1. 客户端连接到Socket.IO服务器
2. 客户端发送 `PLAYER_AUTHENTICATE` 事件进行认证
3. 服务器响应 `PLAYER_AUTHENTICATED` 事件
4. 客户端可以加入房间或开始匹配

#### 游戏状态同步
游戏状态通过以下事件同步：
- `GAME_STATE_UPDATE`: 游戏状态更新
- `GAME_PIECE_SPAWNED`: 新方块生成
- `GAME_LINES_CLEARED`: 行消除
- `GAME_ATTACK_SENT`: 攻击发送
- `GAME_ATTACK_RECEIVED`: 攻击接收

### 游戏逻辑

#### 俄罗斯方块核心
- 方块生成: 使用7-bag随机生成器
- 移动和旋转: 支持标准俄罗斯方块操作
- 行消除: 检测并消除完整的行
- 攻击计算: 根据消除行数计算攻击力

#### 攻击系统
- 基础攻击: 单行 = 1攻击，双行 = 2攻击，三行 = 4攻击，四行 = 8攻击
- 连锁攻击: 连续消除增加攻击力
- 目标选择: 支持随机、攻击者、K.O.s、徽章四种目标模式

#### 排行榜系统
- 实时排名: 根据玩家存活状态和得分排名
- K.O.计数: 淘汰其他玩家获得K.O.计数
- 徽章系统: 获得徽章增强攻击力

## 配置说明

### 环境变量

#### 前端 (.env)
```env
VITE_SERVER_URL=http://localhost:3000
VITE_GAME_VERSION=0.1.0
VITE_DEBUG_MODE=false
```

#### 后端 (.env)
```env
NODE_ENV=development
PORT=3000
REDIS_HOST=localhost
REDIS_PORT=6379
CLIENT_URL=http://localhost:5173
```

### 游戏配置
游戏配置位于 `client/src/game/config/gameConfig.ts`：

```typescript
export const TETRIS_CONFIG = {
  BOARD: {
    WIDTH: 10,
    HEIGHT: 20,
    CELL_SIZE: 30,
  },
  SPEED: {
    INITIAL: 1000,
    MIN: 50,
    SPEED_UP_RATE: 0.9,
  },
  // ... 其他配置
};
```

## 测试

### 运行测试
```bash
# 运行所有测试
npm test

# 运行前端测试
cd client && npm test

# 运行后端测试
cd server && npm test
```

### 测试覆盖
- 单元测试: 游戏逻辑、工具函数
- 集成测试: 网络通信、房间管理
- E2E测试: 完整游戏流程

## 部署

### Docker部署
```bash
# 构建Docker镜像
docker build -t tetris-99-web .

# 运行容器
docker run -p 3000:3000 -p 5173:5173 tetris-99-web
```

### 手动部署
1. 构建生产版本: `npm run build`
2. 启动服务器: `npm start`
3. 配置反向代理 (Nginx/Apache)
4. 配置SSL证书 (HTTPS)

## 性能优化

### 前端优化
- 代码分割: 按需加载游戏资源
- 资源压缩: 图片、音频压缩
- 缓存策略: 静态资源缓存
- 网络优化: WebSocket连接复用

### 后端优化
- 连接池: Redis连接池
- 内存管理: 游戏状态内存优化
- 负载均衡: 多服务器部署
- 监控告警: 性能监控系统

## 故障排除

### 常见问题

#### 连接失败
1. 检查服务器是否运行: `curl http://localhost:3000/health`
2. 检查端口是否被占用
3. 检查防火墙设置

#### 游戏卡顿
1. 检查网络延迟
2. 检查客户端性能
3. 检查服务器负载

#### 内存泄漏
1. 检查游戏场景清理
2. 检查事件监听器清理
3. 使用Chrome DevTools分析内存使用

### 调试工具
- 前端: Chrome DevTools, React DevTools
- 后端: Node.js调试器, Redis监控
- 网络: Wireshark, Socket.IO调试

## 贡献指南

### 代码规范
- 使用TypeScript严格模式
- 遵循ESLint规则
- 使用Prettier格式化代码
- 编写清晰的注释和文档

### Git工作流
1. 创建功能分支: `git checkout -b feature/xxx`
2. 提交更改: `git commit -m "feat: xxx"`
3. 推送分支: `git push origin feature/xxx`
4. 创建Pull Request

### 提交信息规范
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式
- refactor: 代码重构
- test: 测试相关
- chore: 构建过程或辅助工具

## 许可证

本项目仅供学习交流使用，Tetris是任天堂的注册商标。

## 联系方式

如有问题或建议，请通过以下方式联系：
- GitHub Issues: [项目地址]
- 电子邮件: [联系邮箱]

---

*最后更新: 2024年*