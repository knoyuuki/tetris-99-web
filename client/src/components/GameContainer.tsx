import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { gameConfig } from '../game/config/gameConfig';
import { BootScene } from '../game/scenes/BootScene';
import { MainMenuScene } from '../game/scenes/MainMenuScene';
import { GameScene } from '../game/scenes/GameScene';
import { GameManager } from '../game/systems/GameManager';
import './GameContainer.css';

interface GameContainerProps {
  onGameReady?: () => void;
  onGameError?: (error: Error) => void;
}

const GameContainer: React.FC<GameContainerProps> = ({ onGameReady, onGameError }) => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [error, setError] = useState<string | null>(null);

  // 初始化游戏
  useEffect(() => {
    const initGame = async () => {
      try {
        if (!gameContainerRef.current || gameRef.current) {
          return;
        }

        console.log('🎮 Initializing game...');

        // 初始化游戏管理器
        const gameManager = GameManager.getInstance();
        setConnectionStatus('connecting');

        try {
          await gameManager.initialize();
          setConnectionStatus('connected');
          console.log('✅ Game manager initialized');
        } catch (err) {
          console.warn('⚠️ Game manager initialization failed, continuing in offline mode:', err);
          setConnectionStatus('disconnected');
        }

        // 配置游戏场景
        const config = {
          ...gameConfig,
          parent: gameContainerRef.current,
          scene: [BootScene, MainMenuScene, GameScene],
        };

        // 创建Phaser游戏实例
        gameRef.current = new Phaser.Game(config);

        // 监听游戏就绪事件
        gameRef.current.events.once('ready', () => {
          console.log('✅ Game ready');
          setIsInitialized(true);
          onGameReady?.();
        });

        // 监听游戏错误
        gameRef.current.events.on('error', (err: Error) => {
          console.error('❌ Game error:', err);
          setError(err.message);
          onGameError?.(err);
        });

      } catch (err) {
        console.error('❌ Failed to initialize game:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        onGameError?.(err instanceof Error ? err : new Error('Unknown error'));
      }
    };

    initGame();

    // 清理函数
    return () => {
      if (gameRef.current) {
        console.log('🧹 Destroying game instance...');
        gameRef.current.destroy(true);
        gameRef.current = null;
        setIsInitialized(false);
      }

      // 断开游戏管理器连接
      const gameManager = GameManager.getInstance();
      gameManager.disconnect();
    };
  }, [onGameReady, onGameError]);

  // 处理键盘输入
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!gameRef.current || !isInitialized) return;

      const gameManager = GameManager.getInstance();
      const currentScene = gameRef.current.scene.getScenes(true)[0];

      // 游戏场景特定的键盘处理
      if (currentScene.scene.key === 'GameScene') {
        switch (event.key) {
          case 'ArrowLeft':
            gameManager.movePiece('left');
            event.preventDefault();
            break;
          case 'ArrowRight':
            gameManager.movePiece('right');
            event.preventDefault();
            break;
          case 'ArrowDown':
            gameManager.movePiece('down');
            event.preventDefault();
            break;
          case 'ArrowUp':
          case 'z':
          case 'Z':
            gameManager.rotatePiece('cw');
            event.preventDefault();
            break;
          case 'x':
          case 'X':
            gameManager.rotatePiece('ccw');
            event.preventDefault();
            break;
          case ' ':
            gameManager.dropPiece(true);
            event.preventDefault();
            break;
          case 'c':
          case 'C':
            gameManager.holdPiece();
            event.preventDefault();
            break;
          case 'Escape':
            // 暂停游戏
            event.preventDefault();
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isInitialized]);

  // 处理窗口大小变化
  useEffect(() => {
    const handleResize = () => {
      if (gameRef.current && isInitialized) {
        gameRef.current.scale.refresh();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [isInitialized]);

  return (
    <div className="game-container">
      {/* 连接状态指示器 */}
      <div className="connection-status">
        <div className={`status-indicator ${connectionStatus}`} />
        <span className="status-text">
          {connectionStatus === 'connected' && '已连接'}
          {connectionStatus === 'connecting' && '连接中...'}
          {connectionStatus === 'disconnected' && '离线模式'}
        </span>
      </div>

      {/* 错误显示 */}
      {error && (
        <div className="error-overlay">
          <div className="error-content">
            <h3>游戏错误</h3>
            <p>{error}</p>
            <button onClick={() => setError(null)}>关闭</button>
          </div>
        </div>
      )}

      {/* 游戏加载指示器 */}
      {!isInitialized && !error && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <p>游戏加载中...</p>
        </div>
      )}

      {/* 游戏画布容器 */}
      <div
        ref={gameContainerRef}
        id="game-container"
        className="game-canvas-container"
      />

      {/* 控制说明 */}
      <div className="controls-info">
        <div className="controls-section">
          <h4>基本控制</h4>
          <ul>
            <li>← → : 左右移动</li>
            <li>↓ : 加速下落</li>
            <li>↑ / Z : 顺时针旋转</li>
            <li>X : 逆时针旋转</li>
            <li>空格 : 硬降</li>
            <li>C : 保留方块</li>
            <li>ESC : 暂停</li>
          </ul>
        </div>

        <div className="controls-section">
          <h4>目标选择</h4>
          <ul>
            <li>1 : 随机目标</li>
            <li>2 : 攻击者</li>
            <li>3 : K.O.s</li>
            <li>4 : 徽章</li>
            <li>鼠标点击 : 选择特定玩家</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default GameContainer;