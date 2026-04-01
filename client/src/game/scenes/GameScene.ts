import Phaser from 'phaser';
import { TetrisGame } from '../systems/TetrisGame';
import { AttackSystem, PlayerStats } from '../systems/AttackSystem';
import { TETRIS_CONFIG } from '../config/gameConfig';
import { GameManager } from '../systems/GameManager';

export class GameScene extends Phaser.Scene {
  private tetrisGame!: TetrisGame;
  private attackSystem!: AttackSystem;
  private gameManager!: GameManager;

  // 游戏状态
  private isPaused: boolean = false;
  private isGameOver: boolean = false;
  private dropTimer: number = 0;
  private lastDropTime: number = 0;
  private isPracticeMode: boolean = false;

  // 图形对象
  private boardGraphics!: Phaser.GameObjects.Graphics;
  private pieceGraphics!: Phaser.GameObjects.Graphics;
  private uiGraphics!: Phaser.GameObjects.Graphics;

  // 文本对象
  private scoreText!: Phaser.GameObjects.Text;
  private linesText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private badgesText!: Phaser.GameObjects.Text;
  private rankText!: Phaser.GameObjects.Text;
  private targetText!: Phaser.GameObjects.Text;
  private pauseText!: Phaser.GameObjects.Text;
  private gameOverText!: Phaser.GameObjects.Text;

  // 预览区域
  private nextPieceGraphics!: Phaser.GameObjects.Graphics[];
  private heldPieceGraphics!: Phaser.GameObjects.Graphics;

  // 排行榜
  private leaderboardContainer!: Phaser.GameObjects.Container;
  private leaderboardEntries: Phaser.GameObjects.Text[] = [];

  // 攻击效果
  private attackEffects: Phaser.GameObjects.Graphics[] = [];

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data?: { practiceMode?: boolean }) {
    console.log('GameScene init被调用，参数:', data);

    this.tetrisGame = new TetrisGame();
    this.attackSystem = new AttackSystem();
    this.gameManager = GameManager.getInstance();

    this.isPaused = false;
    this.isGameOver = false;
    this.dropTimer = 0;
    this.lastDropTime = 0;
    this.isPracticeMode = data?.practiceMode || false;

    console.log('GameScene 模式:', this.isPracticeMode ? '练习模式' : '多人模式');

    if (this.isPracticeMode) {
      // 单人练习模式：只添加当前玩家
      this.attackSystem.addPlayer('player1', '练习模式');
    } else {
      // 多人模式：初始化测试玩家
      this.attackSystem.addPlayer('player1', '玩家1');
      this.attackSystem.addPlayer('player2', '玩家2');
      this.attackSystem.addPlayer('player3', '玩家3');
      this.attackSystem.addPlayer('player4', '玩家4');
    }
  }

  create() {
    console.log('GameScene create被调用');

    const { width, height } = this.scale;

    // 创建背景
    this.createBackground();

    // 创建游戏板
    this.createBoard();

    // 创建UI元素
    this.createUI();

    // 创建预览区域
    this.createPreviewAreas();

    // 如果不是练习模式，创建排行榜
    if (!this.isPracticeMode) {
      this.createLeaderboard();
    }

    // 设置输入监听
    this.setupInput();

    // 开始游戏循环
    this.lastDropTime = this.time.now;

    // 如果不是练习模式，测试：发送ping到服务器
    if (!this.isPracticeMode && this.gameManager.getConnectionStatus()) {
      this.gameManager.ping();
    }
  }

  private createBackground(): void {
    const { width, height } = this.scale;

    // 渐变背景
    const gradient = this.add.graphics();
    const fillStyle = gradient.fillStyle(0x0a0a1a, 1);
    gradient.fillRect(0, 0, width, height);

    // 网格背景
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a1a2e, 0.5);

    const gridSize = 20;
    for (let x = 0; x < width; x += gridSize) {
      grid.moveTo(x, 0);
      grid.lineTo(x, height);
    }
    for (let y = 0; y < height; y += gridSize) {
      grid.moveTo(0, y);
      grid.lineTo(width, y);
    }
    grid.strokePath();
  }

  private createBoard(): void {
    const boardX = 100;
    const boardY = 50;
    const cellSize = TETRIS_CONFIG.BOARD.CELL_SIZE;

    // 游戏板背景
    this.boardGraphics = this.add.graphics();
    this.drawBoardBackground(boardX, boardY);

    // 当前方块图形
    this.pieceGraphics = this.add.graphics();

    // 更新显示
    this.updateBoard();
  }

  private drawBoardBackground(x: number, y: number): void {
    const width = TETRIS_CONFIG.BOARD.WIDTH;
    const height = TETRIS_CONFIG.BOARD.HEIGHT;
    const cellSize = TETRIS_CONFIG.BOARD.CELL_SIZE;

    this.boardGraphics.clear();

    // 板背景
    this.boardGraphics.fillStyle(0x000000, 0.8);
    this.boardGraphics.fillRect(x, y, width * cellSize, height * cellSize);

    // 网格线
    this.boardGraphics.lineStyle(1, 0x333333, 0.5);
    for (let i = 0; i <= width; i++) {
      this.boardGraphics.moveTo(x + i * cellSize, y);
      this.boardGraphics.lineTo(x + i * cellSize, y + height * cellSize);
    }
    for (let i = 0; i <= height; i++) {
      this.boardGraphics.moveTo(x, y + i * cellSize);
      this.boardGraphics.lineTo(x + width * cellSize, y + i * cellSize);
    }
    this.boardGraphics.strokePath();

    // 边框
    this.boardGraphics.lineStyle(2, 0xffffff, 1);
    this.boardGraphics.strokeRect(x, y, width * cellSize, height * cellSize);
  }

  private createUI(): void {
    const { width } = this.scale;
    const uiX = width - 300;

    // UI背景
    this.uiGraphics = this.add.graphics();
    this.uiGraphics.fillStyle(0x000000, 0.7);

    if (this.isPracticeMode) {
      // 练习模式：较小的UI区域
      this.uiGraphics.fillRect(uiX - 20, 50, 280, 300);
      this.uiGraphics.lineStyle(2, 0x00ff00, 1); // 绿色边框表示练习模式
      this.uiGraphics.strokeRect(uiX - 20, 50, 280, 300);
    } else {
      // 多人模式：较大的UI区域
      this.uiGraphics.fillRect(uiX - 20, 50, 280, 500);
      this.uiGraphics.lineStyle(2, 0x00ffff, 1); // 青色边框表示多人模式
      this.uiGraphics.strokeRect(uiX - 20, 50, 280, 500);
    }

    // 游戏状态文本
    const textStyle = {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    };

    this.scoreText = this.add.text(uiX, 70, '分数: 0', textStyle);
    this.linesText = this.add.text(uiX, 100, '行数: 0', textStyle);
    this.levelText = this.add.text(uiX, 130, '等级: 1', textStyle);
    this.comboText = this.add.text(uiX, 160, '连击: 0', textStyle);

    if (!this.isPracticeMode) {
      // 多人模式特有的UI元素
      this.badgesText = this.add.text(uiX, 190, '徽章: 0', textStyle);
      this.rankText = this.add.text(uiX, 220, '排名: 1/4', textStyle);
      this.targetText = this.add.text(uiX, 250, '目标: 随机', { ...textStyle, color: '#00ffff' });
    } else {
      // 练习模式：显示模式标识
      const practiceText = this.add.text(uiX, 190, '练习模式', { ...textStyle, color: '#00ff00' });
      const tipText = this.add.text(uiX, 220, '按ESC暂停\n按R重新开始', { ...textStyle, fontSize: '16px', color: '#aaaaaa' });
    }

    // 暂停文本（隐藏）
    this.pauseText = this.add.text(this.scale.width / 2, this.scale.height / 2, '游戏暂停\n按ESC继续', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffff00',
      align: 'center',
    });
    this.pauseText.setOrigin(0.5);
    this.pauseText.setVisible(false);

    // 游戏结束文本（隐藏）
    this.gameOverText = this.add.text(this.scale.width / 2, this.scale.height / 2, '游戏结束\n按R重新开始', {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#ff0000',
      align: 'center',
    });
    this.gameOverText.setOrigin(0.5);
    this.gameOverText.setVisible(false);
  }

  private createPreviewAreas(): void {
    const previewX = 500;
    const nextY = 100;
    const holdY = 300;

    // 下一个方块区域
    this.add.text(previewX, nextY - 30, '下一个:', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.nextPieceGraphics = [];
    for (let i = 0; i < 3; i++) {
      const graphics = this.add.graphics();
      graphics.x = previewX;
      graphics.y = nextY + i * 80;
      this.nextPieceGraphics.push(graphics);
    }

    // 保留方块区域
    this.add.text(previewX, holdY - 30, '保留:', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });

    this.heldPieceGraphics = this.add.graphics();
    this.heldPieceGraphics.x = previewX;
    this.heldPieceGraphics.y = holdY;

    this.updatePreviewAreas();
  }

  private createLeaderboard(): void {
    const leaderboardX = 20;
    const leaderboardY = 50;

    // 排行榜标题
    this.add.text(leaderboardX, leaderboardY, '排行榜', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffff00',
    });

    // 排行榜容器
    this.leaderboardContainer = this.add.container(leaderboardX, leaderboardY + 40);

    // 初始化排行榜条目
    for (let i = 0; i < 8; i++) {
      const entry = this.add.text(0, i * 30, '', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#ffffff',
      });
      this.leaderboardEntries.push(entry);
      this.leaderboardContainer.add(entry);
    }

    this.updateLeaderboard();
  }

  private setupInput(): void {
    // 键盘输入
    this.input.keyboard?.on('keydown-LEFT', () => this.movePiece('left'));
    this.input.keyboard?.on('keydown-RIGHT', () => this.movePiece('right'));
    this.input.keyboard?.on('keydown-DOWN', () => this.movePiece('down'));
    this.input.keyboard?.on('keydown-UP', () => this.rotatePiece('cw'));
    this.input.keyboard?.on('keydown-Z', () => this.rotatePiece('ccw'));
    this.input.keyboard?.on('keydown-X', () => this.rotatePiece('cw'));
    this.input.keyboard?.on('keydown-C', () => this.holdPiece());
    this.input.keyboard?.on('keydown-SPACE', () => this.hardDrop());

    // 目标选择（仅在多人模式下可用）
    if (!this.isPracticeMode) {
      this.input.keyboard?.on('keydown-ONE', () => this.setTarget('random'));
      this.input.keyboard?.on('keydown-TWO', () => this.setTarget('attackers'));
      this.input.keyboard?.on('keydown-THREE', () => this.setTarget('k.o.s'));
      this.input.keyboard?.on('keydown-FOUR', () => this.setTarget('badges'));
    }

    // 游戏控制
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-R', () => this.restartGame());
    this.input.keyboard?.on('keydown-P', () => this.togglePause());
  }

  update(time: number, delta: number): void {
    if (this.isPaused || this.isGameOver) {
      return;
    }

    // 自动下落
    this.dropTimer += delta;
    const dropSpeed = this.tetrisGame.getDropSpeed();

    if (this.dropTimer >= dropSpeed) {
      console.log('执行自动下落');
      this.movePiece('down');
      this.dropTimer = 0;
    }

    // 更新显示
    this.updateBoard();
    this.updateUI();
    this.updatePreviewAreas();

    // 如果不是练习模式，更新排行榜
    if (!this.isPracticeMode) {
      this.updateLeaderboard();
    }

    // 更新攻击效果
    this.updateAttackEffects(delta);
  }

  private updateBoard(): void {
    const boardX = 100;
    const boardY = 50;
    const cellSize = TETRIS_CONFIG.BOARD.CELL_SIZE;
    const state = this.tetrisGame.getState();

    // 清除之前的图形
    this.pieceGraphics.clear();

    // 绘制已锁定的方块
    for (let y = 0; y < state.board.length; y++) {
      for (let x = 0; x < state.board[y].length; x++) {
        if (state.board[y][x] !== 0) {
          this.drawBlock(
            this.pieceGraphics,
            boardX + x * cellSize,
            boardY + y * cellSize,
            cellSize,
            state.board[y][x]
          );
        }
      }
    }

    // 绘制当前方块
    if (state.currentPiece) {
      const { shape, position, color } = state.currentPiece;

      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x]) {
            this.drawBlock(
              this.pieceGraphics,
              boardX + (position.x + x) * cellSize,
              boardY + (position.y + y) * cellSize,
              cellSize,
              color,
              true // 当前方块有边框
            );
          }
        }
      }
    }

    // 绘制幽灵方块
    const ghostPiece = this.tetrisGame.getGhostPiece();
    if (ghostPiece) {
      const { shape, position, color } = ghostPiece;

      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x]) {
            this.drawGhostBlock(
              boardX + (position.x + x) * cellSize,
              boardY + (position.y + y) * cellSize,
              cellSize,
              color
            );
          }
        }
      }
    }
  }

  private drawBlock(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    size: number,
    color: number,
    withBorder: boolean = false
  ): void {
    // 方块主体
    graphics.fillStyle(color, 1);
    graphics.fillRect(x + 1, y + 1, size - 2, size - 2);

    // 3D效果：高光和阴影
    const highlight = Phaser.Display.Color.ValueToColor(color).brighten(30).color;
    const shadow = Phaser.Display.Color.ValueToColor(color).darken(30).color;

    // 高光（左上）
    graphics.fillStyle(highlight, 0.8);
    graphics.fillRect(x + 1, y + 1, size - 2, 2);
    graphics.fillRect(x + 1, y + 1, 2, size - 2);

    // 阴影（右下）
    graphics.fillStyle(shadow, 0.8);
    graphics.fillRect(x + 1, y + size - 3, size - 2, 2);
    graphics.fillRect(x + size - 3, y + 1, 2, size - 2);

    // 边框
    if (withBorder) {
      graphics.lineStyle(2, 0xffffff, 0.8);
      graphics.strokeRect(x, y, size, size);
    }
  }

  private drawGhostBlock(x: number, y: number, size: number, color: number): void {
    const ghostGraphics = this.add.graphics();

    // 半透明方块
    ghostGraphics.fillStyle(color, 0.3);
    ghostGraphics.fillRect(x + 1, y + 1, size - 2, size - 2);

    // 虚线边框 - 使用自定义虚线绘制
    ghostGraphics.lineStyle(1, 0xffffff, 0.5);
    this.drawDashedRect(ghostGraphics, x, y, size, size, 4, 4);

    // 添加到攻击效果列表，稍后清除
    this.attackEffects.push(ghostGraphics);
  }

  private drawDashedRect(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    height: number,
    dashLength: number = 4,
    gapLength: number = 4
  ): void {
    const totalDashLength = dashLength + gapLength;

    // 绘制顶部虚线
    for (let i = x; i < x + width; i += totalDashLength) {
      const segmentEnd = Math.min(i + dashLength, x + width);
      if (segmentEnd > i) {
        graphics.moveTo(i, y);
        graphics.lineTo(segmentEnd, y);
      }
    }

    // 绘制右侧虚线
    for (let i = y; i < y + height; i += totalDashLength) {
      const segmentEnd = Math.min(i + dashLength, y + height);
      if (segmentEnd > i) {
        graphics.moveTo(x + width, i);
        graphics.lineTo(x + width, segmentEnd);
      }
    }

    // 绘制底部虚线
    for (let i = x + width; i > x; i -= totalDashLength) {
      const segmentStart = Math.max(i - dashLength, x);
      if (i > segmentStart) {
        graphics.moveTo(i, y + height);
        graphics.lineTo(segmentStart, y + height);
      }
    }

    // 绘制左侧虚线
    for (let i = y + height; i > y; i -= totalDashLength) {
      const segmentStart = Math.max(i - dashLength, y);
      if (i > segmentStart) {
        graphics.moveTo(x, i);
        graphics.lineTo(x, segmentStart);
      }
    }

    graphics.strokePath();
  }

  private updateUI(): void {
    const state = this.tetrisGame.getState();

    this.scoreText.setText(`分数: ${state.score}`);
    this.linesText.setText(`行数: ${state.lines}`);
    this.levelText.setText(`等级: ${state.level}`);
    this.comboText.setText(`连击: ${state.combo}`);

    if (!this.isPracticeMode) {
      // 多人模式：更新多人游戏特有的UI
      const playerStats = this.attackSystem.getPlayerStats('player1');
      const rankings = this.attackSystem.getRankings();
      const playerRank = rankings.find(r => r.playerId === 'player1')?.rank || 1;

      this.badgesText.setText(`徽章: ${playerStats?.badges || 0}`);
      this.rankText.setText(`排名: ${playerRank}/${rankings.length}`);

      // 更新目标显示
      const targetType = this.attackSystem['targetSelection']; // 访问私有属性
      this.targetText.setText(`目标: ${this.getTargetTypeText(targetType)}`);
    }
  }

  private getTargetTypeText(type: string): string {
    switch (type) {
      case 'random': return '随机';
      case 'attackers': return '攻击者';
      case 'k.o.s': return 'K.O.s';
      case 'badges': return '徽章';
      default: return '随机';
    }
  }

  private updatePreviewAreas(): void {
    const state = this.tetrisGame.getState();
    const cellSize = 20;

    // 清除之前的图形
    this.nextPieceGraphics.forEach(g => g.clear());
    this.heldPieceGraphics.clear();

    // 绘制下一个方块
    for (let i = 0; i < Math.min(3, state.nextPieces.length); i++) {
      const pieceType = state.nextPieces[i];
      const config = TETRIS_CONFIG.BLOCKS[pieceType];
      const graphics = this.nextPieceGraphics[i];

      graphics.clear();

      for (let y = 0; y < config.shape.length; y++) {
        for (let x = 0; x < config.shape[y].length; x++) {
          if (config.shape[y][x]) {
            this.drawBlock(
              graphics,
              x * cellSize,
              y * cellSize,
              cellSize,
              config.color
            );
          }
        }
      }
    }

    // 绘制保留方块
    if (state.heldPiece) {
      const config = TETRIS_CONFIG.BLOCKS[state.heldPiece];

      for (let y = 0; y < config.shape.length; y++) {
        for (let x = 0; x < config.shape[y].length; x++) {
          if (config.shape[y][x]) {
            this.drawBlock(
              this.heldPieceGraphics,
              x * cellSize,
              y * cellSize,
              cellSize,
              config.color
            );
          }
        }
      }
    }
  }

  private updateLeaderboard(): void {
    const rankings = this.attackSystem.getRankings();

    for (let i = 0; i < this.leaderboardEntries.length; i++) {
      const entry = this.leaderboardEntries[i];

      if (i < rankings.length) {
        const player = rankings[i];
        const prefix = player.isAlive ? '●' : '✗';
        const color = player.isAlive ? '#ffffff' : '#888888';
        const isCurrentPlayer = player.playerId === 'player1';

        entry.setText(`${prefix} ${player.rank}. ${player.nickname} - ${player.score}`);
        entry.setColor(isCurrentPlayer ? '#00ffff' : color);
        entry.setVisible(true);
      } else {
        entry.setVisible(false);
      }
    }
  }

  private updateAttackEffects(delta: number): void {
    // 清除旧的攻击效果
    while (this.attackEffects.length > 20) {
      const effect = this.attackEffects.shift();
      effect?.destroy();
    }

    // 更新现有效果（例如淡出）
    for (let i = this.attackEffects.length - 1; i >= 0; i--) {
      const effect = this.attackEffects[i];
      const alpha = effect.alpha - delta * 0.001;

      if (alpha <= 0) {
        effect.destroy();
        this.attackEffects.splice(i, 1);
      } else {
        effect.setAlpha(alpha);
      }
    }
  }

  private movePiece(direction: 'left' | 'right' | 'down'): void {
    if (this.isPaused || this.isGameOver) return;

    const moved = this.tetrisGame.move(direction);
    if (moved) {
      this.updateBoard();
    }
  }

  private rotatePiece(direction: 'cw' | 'ccw'): void {
    if (this.isPaused || this.isGameOver) return;

    const rotated = this.tetrisGame.rotate(direction);
    if (rotated) {
      this.updateBoard();

      // 检查T-spin
      const state = this.tetrisGame.getState();
      if (state.currentPiece?.type === 'T') {
        // 这里可以添加T-spin的视觉反馈
      }
    }
  }

  private hardDrop(): void {
    if (this.isPaused || this.isGameOver) return;

    const dropDistance = this.tetrisGame.hardDrop();
    if (dropDistance > 0) {
      this.updateBoard();

      // 硬降效果
      this.createDropEffect(dropDistance);
    }
  }

  private holdPiece(): void {
    if (this.isPaused || this.isGameOver) return;

    const held = this.tetrisGame.hold();
    if (held) {
      this.updateBoard();
      this.updatePreviewAreas();
    }
  }

  private setTarget(type: 'random' | 'attackers' | 'k.o.s' | 'badges'): void {
    this.attackSystem.setTargetSelection(type);

    // 目标切换效果
    this.createTargetSwitchEffect(type);
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    this.pauseText.setVisible(this.isPaused);

    if (this.isPaused) {
      this.pauseText.setText('游戏暂停\n按ESC继续');
    }
  }

  private restartGame(): void {
    this.tetrisGame.reset();
    this.attackSystem.reset();
    this.isGameOver = false;
    this.gameOverText.setVisible(false);

    // 根据模式重新初始化玩家
    if (this.isPracticeMode) {
      this.attackSystem.addPlayer('player1', '练习模式');
    } else {
      this.attackSystem.addPlayer('player1', '玩家1');
      this.attackSystem.addPlayer('player2', '玩家2');
      this.attackSystem.addPlayer('player3', '玩家3');
      this.attackSystem.addPlayer('player4', '玩家4');
    }

    this.updateBoard();
    this.updateUI();
  }

  private createDropEffect(distance: number): void {
    const graphics = this.add.graphics();
    const boardX = 100;
    const boardY = 50;
    const cellSize = TETRIS_CONFIG.BOARD.CELL_SIZE;

    // 创建下落轨迹效果 - 使用虚线
    graphics.lineStyle(2, 0x00ffff, 0.8);

    const state = this.tetrisGame.getState();
    if (state.currentPiece) {
      const { shape, position } = state.currentPiece;

      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x]) {
            const startX = boardX + (position.x + x) * cellSize + cellSize / 2;
            const startY = boardY + (position.y + y - distance) * cellSize + cellSize / 2;
            const endX = startX;
            const endY = boardY + (position.y + y) * cellSize + cellSize / 2;

            // 绘制虚线
            this.drawDashedLine(graphics, startX, startY, endX, endY, 4, 4);
          }
        }
      }
    }

    // 添加到效果列表
    this.attackEffects.push(graphics);
  }

  private drawDashedLine(
    graphics: Phaser.GameObjects.Graphics,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    dashLength: number = 4,
    gapLength: number = 4
  ): void {
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const totalDashLength = dashLength + gapLength;

    if (distance === 0) return;

    const unitX = dx / distance;
    const unitY = dy / distance;

    let drawn = 0;
    while (drawn < distance) {
      const segmentStart = drawn;
      const segmentEnd = Math.min(drawn + dashLength, distance);

      if (segmentEnd > segmentStart) {
        const x1 = startX + unitX * segmentStart;
        const y1 = startY + unitY * segmentStart;
        const x2 = startX + unitX * segmentEnd;
        const y2 = startY + unitY * segmentEnd;

        graphics.moveTo(x1, y1);
        graphics.lineTo(x2, y2);
      }

      drawn += totalDashLength;
    }

    graphics.strokePath();
  }

  private createTargetSwitchEffect(type: string): void {
    const graphics = this.add.graphics();
    const { width, height } = this.scale;

    // 创建目标切换的闪光效果
    graphics.fillStyle(0x00ffff, 0.3);
    graphics.fillRect(0, 0, width, height);

    // 添加文字效果
    const text = this.add.text(width / 2, height / 2, `目标: ${this.getTargetTypeText(type)}`, {
      fontFamily: 'Arial',
      fontSize: '48px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 6,
    });
    text.setOrigin(0.5);
    text.setAlpha(0);

    // 动画
    this.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 500,
      ease: 'Power2',
      onComplete: () => graphics.destroy(),
    });

    this.tweens.add({
      targets: text,
      alpha: 1,
      y: height / 2 - 50,
      duration: 300,
      ease: 'Power2',
      yoyo: true,
      onComplete: () => text.destroy(),
    });

    // 添加到效果列表
    this.attackEffects.push(graphics);
  }

  // 处理游戏结束
  private handleGameOver(): void {
    this.isGameOver = true;
    this.gameOverText.setVisible(true);

    // 游戏结束效果
    this.createGameOverEffect();
  }

  private createGameOverEffect(): void {
    const graphics = this.add.graphics();
    const { width, height } = this.scale;

    // 红色覆盖层
    graphics.fillStyle(0xff0000, 0.2);
    graphics.fillRect(0, 0, width, height);

    // 闪烁效果
    this.tweens.add({
      targets: graphics,
      alpha: 0.1,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    this.attackEffects.push(graphics);
  }

  // 处理攻击
  private handleAttack(attackData: any): void {
    // 创建攻击效果
    this.createAttackEffect(attackData);

    // 更新排行榜
    this.updateLeaderboard();

    // 检查游戏是否结束
    const playerStats = this.attackSystem.getPlayerStats('player1');
    if (playerStats && !playerStats.isAlive) {
      this.handleGameOver();
    }
  }

  private createAttackEffect(attackData: any): void {
    const graphics = this.add.graphics();
    const { width, height } = this.scale;

    // 根据攻击类型选择颜色
    let color = 0xffffff;
    switch (attackData.attackType) {
      case 't_spin':
        color = 0xff00ff; // 紫色
        break;
      case 'all_clear':
        color = 0xffff00; // 黄色
        break;
      case 'back_to_back':
        color = 0x00ffff; // 青色
        break;
      case 'combo':
        color = 0xff8800; // 橙色
        break;
    }

    // 攻击闪光效果
    graphics.fillStyle(color, 0.3);
    graphics.fillRect(0, 0, width, height);

    // 攻击力显示
    const text = this.add.text(width / 2, 100, `攻击力: ${attackData.power}`, {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
    });
    text.setOrigin(0.5);

    // 动画
    this.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => graphics.destroy(),
    });

    this.tweens.add({
      targets: text,
      y: 150,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => text.destroy(),
    });

    this.attackEffects.push(graphics);
  }

  // 场景清理
  shutdown(): void {
    // 清理所有图形对象
    this.boardGraphics.destroy();
    this.pieceGraphics.destroy();
    this.uiGraphics.destroy();
    this.heldPieceGraphics.destroy();
    this.nextPieceGraphics.forEach(g => g.destroy());
    this.attackEffects.forEach(effect => effect.destroy());

    // 移除输入监听
    this.input.keyboard?.removeAllKeys();
  }
}