import Phaser from 'phaser';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 1024,
  height: 768,
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    min: {
      width: 800,
      height: 600,
    },
    max: {
      width: 1280,
      height: 960,
    },
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [],
  fps: {
    target: 60,
    forceSetTimeOut: true,
  },
  pixelArt: false,
  antialias: true,
  roundPixels: false,
};

export const TETRIS_CONFIG = {
  // 游戏板配置
  BOARD: {
    WIDTH: 10,
    HEIGHT: 20,
    CELL_SIZE: 30,
    VISIBLE_HEIGHT: 20,
  },

  // 方块配置
  BLOCKS: {
    I: { shape: [[1, 1, 1, 1]], color: 0x00ffff },
    J: { shape: [[1, 0, 0], [1, 1, 1]], color: 0x0000ff },
    L: { shape: [[0, 0, 1], [1, 1, 1]], color: 0xff7f00 },
    O: { shape: [[1, 1], [1, 1]], color: 0xffff00 },
    S: { shape: [[0, 1, 1], [1, 1, 0]], color: 0x00ff00 },
    T: { shape: [[0, 1, 0], [1, 1, 1]], color: 0x800080 },
    Z: { shape: [[1, 1, 0], [0, 1, 1]], color: 0xff0000 },
  },

  // 游戏速度配置
  SPEED: {
    INITIAL: 1000, // 初始下落速度（毫秒）
    MIN: 50,       // 最小下落速度
    SPEED_UP_RATE: 0.9, // 每级速度提升比例
  },

  // 得分配置
  SCORE: {
    SINGLE: 100,
    DOUBLE: 300,
    TRIPLE: 500,
    TETRIS: 800,
    T_SPIN: 400,
    T_SPIN_MINI: 100,
    BACK_TO_BACK_MULTIPLIER: 1.5,
    COMBO_MULTIPLIER: 50,
  },
};