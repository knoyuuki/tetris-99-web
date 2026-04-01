#!/bin/bash

echo "🚀 Tetris 99 Web 项目依赖安装脚本"
echo "======================================"

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误：请在项目根目录运行此脚本"
    exit 1
fi

echo "📦 步骤 1: 安装根项目依赖..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 根项目依赖安装失败"
    exit 1
fi

echo "✅ 根项目依赖安装完成"

echo ""
echo "📦 步骤 2: 安装前端依赖..."
cd client

# 先安装基础依赖，避免版本冲突
echo "安装React和TypeScript基础依赖..."
npm install react@^19.2.4 react-dom@^19.2.4
npm install typescript@~5.9.3 @types/node@^24.12.0 @types/react@^19.2.14 @types/react-dom@^19.2.3

echo "安装Vite和构建工具..."
npm install vite@^8.0.1 @vitejs/plugin-react@^6.0.1

echo "安装游戏引擎..."
npm install phaser@^3.85.0 @types/phaser@^3.85.0

echo "安装网络通信库..."
npm install socket.io-client@^4.8.1

echo "安装状态管理和工具库..."
npm install zustand@^5.0.2 react-router-dom@^7.4.1 classnames@^2.5.1 lodash@^4.17.21 @types/lodash@^4.17.16

echo "安装代码质量工具..."
npm install eslint@^9.39.4 @eslint/js@^9.39.4 eslint-plugin-react-hooks@^7.0.1 eslint-plugin-react-refresh@^0.5.2
npm install @typescript-eslint/parser@^8.57.0 @typescript-eslint/eslint-plugin@^8.57.0
npm install prettier@^3.5.3 eslint-config-prettier@^10.1.1 eslint-plugin-prettier@^5.2.6
npm install globals@^17.4.0 typescript-eslint@^8.57.0

if [ $? -ne 0 ]; then
    echo "❌ 前端依赖安装失败"
    exit 1
fi

echo "✅ 前端依赖安装完成"
cd ..

echo ""
echo "📦 步骤 3: 安装后端依赖..."
cd server

# 先安装基础依赖
echo "安装Node.js基础依赖..."
npm install express@^5.1.0 socket.io@^4.8.1 ioredis@^5.5.0
npm install cors@^2.8.5 helmet@^8.0.0 compression@^1.7.4 dotenv@^16.4.7
npm install winston@^3.17.0 uuid@^11.0.6 lodash@^4.17.21

echo "安装TypeScript开发依赖..."
npm install typescript@^5.7.3 tsx@^4.19.3
npm install @types/node@^24.12.0 @types/express@^5.0.1 @types/cors@^2.8.17 @types/compression@^1.7.5 @types/lodash@^4.17.16

echo "安装代码质量工具..."
npm install eslint@^9.39.4 @typescript-eslint/parser@^8.57.0 @typescript-eslint/eslint-plugin@^8.57.0
npm install prettier@^3.5.3
npm install vitest@^3.0.5 @vitest/coverage-v8@^3.0.5

if [ $? -ne 0 ]; then
    echo "❌ 后端依赖安装失败"
    exit 1
fi

echo "✅ 后端依赖安装完成"
cd ..

echo ""
echo "======================================"
echo "🎉 所有依赖安装完成！"
echo ""
echo "接下来可以运行以下命令："
echo "1. 开发模式: npm run dev"
echo "2. 构建项目: npm run build"
echo "3. 启动生产服务器: npm start"
echo ""
echo "前端开发服务器: http://localhost:5173"
echo "后端API服务器: http://localhost:3000"
echo "======================================"