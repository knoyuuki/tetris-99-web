import { useState, useEffect } from 'react';
import GameContainer from './components/GameContainer';
import './App.css';

function App() {
  const [gameReady, setGameReady] = useState(false);
  const [gameError, setGameError] = useState<string | null>(null);

  const handleGameReady = () => {
    console.log('🎮 Game is ready!');
    setGameReady(true);
    setGameError(null);
  };

  const handleGameError = (error: Error) => {
    console.error('❌ Game error:', error);
    setGameError(error.message);
    setGameReady(false);
  };

  useEffect(() => {
    // 页面加载时的初始化
    console.log('🚀 Tetris 99 Web Edition');
    console.log('📅', new Date().toLocaleString());

    // 清理函数
    return () => {
      console.log('🧹 App cleanup');
    };
  }, []);

  return (
    <div className="app">
      {/* 标题栏 */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="title-main">TETRIS</span>
            <span className="title-sub">99</span>
            <span className="title-edition">WEB EDITION</span>
          </h1>
          <div className="header-info">
            <div className="info-item">
              <span className="info-label">版本:</span>
              <span className="info-value">v0.1.0</span>
            </div>
            <div className="info-item">
              <span className="info-label">状态:</span>
              <span className={`info-value ${gameReady ? 'status-ready' : 'status-loading'}`}>
                {gameReady ? '就绪' : '加载中...'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 主游戏区域 */}
      <main className="app-main">
        <GameContainer
          onGameReady={handleGameReady}
          onGameError={handleGameError}
        />
      </main>

      {/* 错误提示 */}
      {gameError && (
        <div className="app-error">
          <div className="error-card">
            <h3>游戏初始化失败</h3>
            <p>{gameError}</p>
            <div className="error-actions">
              <button
                className="error-button"
                onClick={() => window.location.reload()}
              >
                重新加载
              </button>
              <button
                className="error-button secondary"
                onClick={() => setGameError(null)}
              >
                忽略
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 页脚 */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>控制说明</h4>
            <ul>
              <li>方向键: 移动方块</li>
              <li>Z/X: 旋转方块</li>
              <li>空格: 硬降</li>
              <li>C: 保留方块</li>
              <li>ESC: 暂停游戏</li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>游戏模式</h4>
            <ul>
              <li>快速匹配: 自动匹配99名玩家</li>
              <li>创建房间: 自定义游戏设置</li>
              <li>加入房间: 与朋友一起游戏</li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>关于</h4>
            <p>
              Tetris 99 Web Edition 是基于Web的99人俄罗斯方块对战游戏。
              使用现代Web技术实现，支持实时多人对战。
            </p>
            <div className="tech-stack">
              <span className="tech-tag">React</span>
              <span className="tech-tag">TypeScript</span>
              <span className="tech-tag">Phaser 3</span>
              <span className="tech-tag">Socket.IO</span>
              <span className="tech-tag">Node.js</span>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2024 Tetris 99 Web Edition. 仅供学习交流使用。</p>
          <p className="disclaimer">
            本项目为开源学习项目，与任天堂官方无关。Tetris是任天堂的注册商标。
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
