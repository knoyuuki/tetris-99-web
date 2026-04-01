import { TETRIS_CONFIG } from '../config/gameConfig';

export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Direction = 'left' | 'right' | 'down';
export type Rotation = 'cw' | 'ccw' | '180';

export interface Position {
  x: number;
  y: number;
}

export interface Tetromino {
  type: TetrominoType;
  shape: number[][];
  position: Position;
  rotation: number; // 0-3
  color: number;
}

export interface GameState {
  board: number[][];
  currentPiece: Tetromino | null;
  nextPieces: TetrominoType[];
  heldPiece: TetrominoType | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  combo: number;
  backToBack: boolean;
  gameOver: boolean;
  lastAction: 'move' | 'rotate' | 'drop' | 'hold' | 'clear' | null;
}

export interface ClearResult {
  lines: number[];
  isTSpin: boolean;
  isTSpinMini: boolean;
  isPerfectClear: boolean;
  attackPower: number;
}

export class TetrisGame {
  private board: number[][];
  private currentPiece: Tetromino | null;
  private nextPieces: TetrominoType[];
  private heldPiece: TetrominoType | null;
  private canHold: boolean;

  private score: number;
  private lines: number;
  private level: number;
  private combo: number;
  private backToBack: boolean;
  private gameOver: boolean;
  private lastAction: 'move' | 'rotate' | 'drop' | 'hold' | 'clear' | null;

  private pieceBag: TetrominoType[];
  private randomSeed: number;

  constructor() {
    this.board = this.createEmptyBoard();
    this.currentPiece = null;
    this.nextPieces = [];
    this.heldPiece = null;
    this.canHold = true;

    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = 0;
    this.backToBack = false;
    this.gameOver = false;
    this.lastAction = null;

    this.pieceBag = [];
    this.randomSeed = Date.now();

    this.initializePieceBag();
    this.spawnNewPiece();
  }

  private createEmptyBoard(): number[][] {
    const board: number[][] = [];
    for (let y = 0; y < TETRIS_CONFIG.BOARD.HEIGHT; y++) {
      board[y] = [];
      for (let x = 0; x < TETRIS_CONFIG.BOARD.WIDTH; x++) {
        board[y][x] = 0;
      }
    }
    return board;
  }

  private initializePieceBag(): void {
    // 7-bag随机生成器：保证每7个方块包含所有类型
    const allPieces: TetrominoType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    this.shuffleArray(allPieces);
    this.pieceBag = allPieces;
  }

  private shuffleArray(array: TetrominoType[]): void {
    // 确定性随机数生成器
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  private random(): number {
    // 简单的伪随机数生成器
    this.randomSeed = (this.randomSeed * 9301 + 49297) % 233280;
    return this.randomSeed / 233280;
  }

  private getNextPiece(): TetrominoType {
    if (this.pieceBag.length === 0) {
      this.initializePieceBag();
    }
    const piece = this.pieceBag.shift()!;

    // 确保有足够的预览方块
    if (this.nextPieces.length < 5) {
      this.nextPieces.push(...this.generateNextPieces(5 - this.nextPieces.length));
    }

    return piece;
  }

  private generateNextPieces(count: number): TetrominoType[] {
    const pieces: TetrominoType[] = [];
    for (let i = 0; i < count; i++) {
      if (this.pieceBag.length === 0) {
        this.initializePieceBag();
      }
      pieces.push(this.pieceBag.shift()!);
    }
    return pieces;
  }

  private createTetromino(type: TetrominoType): Tetromino {
    const config = TETRIS_CONFIG.BLOCKS[type];
    return {
      type,
      shape: config.shape,
      position: { x: Math.floor(TETRIS_CONFIG.BOARD.WIDTH / 2) - 1, y: 0 },
      rotation: 0,
      color: config.color,
    };
  }

  public spawnNewPiece(): boolean {
    const pieceType = this.nextPieces.shift() || this.getNextPiece();
    this.currentPiece = this.createTetromino(pieceType);

    console.log('=== spawnNewPiece开始 ===');
    console.log('生成', pieceType, '方块，位置:', this.currentPiece.position, '形状:', this.currentPiece.shape);

    // 检查新方块与棋盘的碰撞
    const collision = this.checkCollision(this.currentPiece);
    console.log('碰撞检测结果:', collision);

    if (collision) {
      console.log('spawnNewPiece: 生成时发生碰撞，游戏结束');
      // 打印碰撞位置的棋盘状态
      console.log('碰撞位置的棋盘状态:');
      const { shape, position } = this.currentPiece;
      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x]) {
            const boardX = position.x + x;
            const boardY = position.y + y;
            if (boardY >= 0 && boardY < TETRIS_CONFIG.BOARD.HEIGHT && boardX >= 0 && boardX < TETRIS_CONFIG.BOARD.WIDTH) {
              console.log(`  位置 (${boardX},${boardY}): 棋盘值=${this.board[boardY][boardX]}`);
            }
          }
        }
      }
      this.gameOver = true;
      console.log('=== spawnNewPiece结束（游戏结束）===');
      return false;
    }

    this.canHold = true;
    console.log('spawnNewPiece: 成功生成新方块');
    console.log('=== spawnNewPiece结束 ===');
    return true;
  }

  public move(direction: Direction): boolean {
    if (!this.currentPiece || this.gameOver) return false;

    console.log(`move: 方向=${direction}, 当前位置=(${this.currentPiece.position.x},${this.currentPiece.position.y})`);

    const newPosition = { ...this.currentPiece.position };
    switch (direction) {
      case 'left':
        newPosition.x--;
        break;
      case 'right':
        newPosition.x++;
        break;
      case 'down':
        newPosition.y++;
        break;
    }

    console.log(`move: 新位置=(${newPosition.x},${newPosition.y})`);

    const movedPiece = { ...this.currentPiece, position: newPosition };

    if (!this.checkCollision(movedPiece)) {
      this.currentPiece = movedPiece;
      this.lastAction = 'move';
      console.log(`move: 移动成功，更新后位置=(${this.currentPiece.position.x},${this.currentPiece.position.y})`);
      return true;
    }

    console.log(`move: 移动失败，发生碰撞`);

    // 如果是向下移动碰撞，锁定方块
    if (direction === 'down') {
      console.log(`move: 向下移动碰撞，调用lockPiece`);
      this.lockPiece();
    }

    return false;
  }

  public rotate(rotation: Rotation): boolean {
    if (!this.currentPiece || this.gameOver) return false;

    console.log('rotate: 旋转前', this.currentPiece.type, '形状:', this.currentPiece.shape, '旋转状态:', this.currentPiece.rotation);

    let newRotation = this.currentPiece.rotation;
    switch (rotation) {
      case 'cw':
        newRotation = (newRotation + 1) % 4;
        break;
      case 'ccw':
        newRotation = (newRotation + 3) % 4;
        break;
      case '180':
        newRotation = (newRotation + 2) % 4;
        break;
    }

    const rotationDelta = ((newRotation - this.currentPiece.rotation) + 4) % 4;
    console.log('rotate: 新旋转状态', newRotation, '旋转增量', rotationDelta);

    const rotatedShape = this.rotateShape(this.currentPiece.shape, rotationDelta);
    console.log('rotate: 旋转后形状', rotatedShape);

    const rotatedPiece = {
      ...this.currentPiece,
      shape: rotatedShape,
      rotation: newRotation,
    };

    // 尝试墙踢（Wall Kick）
    const kickTests = this.getKickTests(this.currentPiece.type, this.currentPiece.rotation, newRotation);

    for (const kick of kickTests) {
      const kickedPiece = {
        ...rotatedPiece,
        position: {
          x: rotatedPiece.position.x + kick.x,
          y: rotatedPiece.position.y + kick.y,
        },
      };

      if (!this.checkCollision(kickedPiece)) {
        this.currentPiece = kickedPiece;
        this.lastAction = 'rotate';
        console.log('rotate: 旋转成功，新位置', this.currentPiece.position);
        return true;
      }
    }

    console.log('rotate: 旋转失败，所有墙踢测试都碰撞');
    return false;
  }

  private getKickTests(type: TetrominoType, fromRotation: number, toRotation: number): Position[] {
    // SRS（Super Rotation System）墙踢表
    const kickTable = {
      'I': [
        [[{x:0, y:0}, {x:-1, y:0}, {x:2, y:0}, {x:-1, y:0}, {x:2, y:0}],  // 0>>1
         [{x:-1, y:0}, {x:0, y:0}, {x:0, y:0}, {x:0, y:1}, {x:0, y:-2}],  // 1>>0
         [{x:-1, y:1}, {x:1, y:1}, {x:-2, y:1}, {x:1, y:0}, {x:-2, y:0}], // 1>>2
         [{x:0, y:1}, {x:0, y:1}, {x:0, y:1}, {x:0, y:-1}, {x:0, y:2}],   // 2>>1
         [{x:0, y:1}, {x:0, y:1}, {x:0, y:1}, {x:0, y:-1}, {x:0, y:2}],   // 2>>3
         [{x:1, y:0}, {x:0, y:0}, {x:0, y:0}, {x:0, y:-1}, {x:0, y:2}],   // 3>>2
         [{x:1, y:0}, {x:-1, y:0}, {x:2, y:0}, {x:-1, y:0}, {x:2, y:0}],  // 3>>0
         [{x:0, y:0}, {x:1, y:0}, {x:-2, y:0}, {x:1, y:0}, {x:-2, y:0}]], // 0>>3
      ],
      'default': [
        [[{x:0, y:0}, {x:-1, y:0}, {x:-1, y:1}, {x:0, y:-2}, {x:-1, y:-2}], // 0>>1
         [{x:0, y:0}, {x:1, y:0}, {x:1, y:-1}, {x:0, y:2}, {x:1, y:2}],    // 1>>0
         [{x:0, y:0}, {x:1, y:0}, {x:1, y:-1}, {x:0, y:2}, {x:1, y:2}],    // 1>>2
         [{x:0, y:0}, {x:-1, y:0}, {x:-1, y:1}, {x:0, y:-2}, {x:-1, y:-2}], // 2>>1
         [{x:0, y:0}, {x:1, y:0}, {x:1, y:1}, {x:0, y:-2}, {x:1, y:-2}],   // 2>>3
         [{x:0, y:0}, {x:-1, y:0}, {x:-1, y:-1}, {x:0, y:2}, {x:-1, y:2}], // 3>>2
         [{x:0, y:0}, {x:-1, y:0}, {x:-1, y:-1}, {x:0, y:2}, {x:-1, y:2}], // 3>>0
         [{x:0, y:0}, {x:1, y:0}, {x:1, y:1}, {x:0, y:-2}, {x:1, y:-2}]],  // 0>>3
      ],
    };

    const table = type === 'I' ? kickTable.I : kickTable.default;
    const index = fromRotation * 2 + (toRotation > fromRotation ? 0 : 1);
    return table[0][index];
  }

  private rotateShape(shape: number[][], rotation: number): number[][] {
    // 获取原始形状的尺寸
    const rows = shape.length;
    const cols = shape[0].length;

    // 旋转后的新尺寸：90度旋转会交换行和列
    const newRows = rotation % 2 === 0 ? rows : cols;
    const newCols = rotation % 2 === 0 ? cols : rows;

    const rotated: number[][] = [];

    // 初始化新数组
    for (let y = 0; y < newRows; y++) {
      rotated[y] = new Array(newCols).fill(0);
    }

    // 填充旋转后的数组
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (shape[y][x]) {
          let newX, newY;

          switch (rotation) {
            case 1: // 90度顺时针
              newX = rows - 1 - y;
              newY = x;
              break;
            case -1: // 90度逆时针
            case 3: // 等同于逆时针
              newX = y;
              newY = cols - 1 - x;
              break;
            case 2: // 180度
              newX = cols - 1 - x;
              newY = rows - 1 - y;
              break;
            default: // 0度
              newX = x;
              newY = y;
          }

          rotated[newY][newX] = shape[y][x];
        }
      }
    }

    return rotated;
  }

  public hardDrop(): number {
    if (!this.currentPiece || this.gameOver) return 0;

    console.log('hardDrop开始，当前方块位置:', this.currentPiece.position);
    let dropDistance = 0;
    let lastMoveSuccess = true;

    while (lastMoveSuccess) {
      lastMoveSuccess = this.move('down');
      if (lastMoveSuccess) {
        dropDistance++;
      }
    }

    console.log('hardDrop完成，下落距离:', dropDistance);

    // 注意：move('down')在碰撞时已经调用了lockPiece()
    // 所以这里不需要再次调用
    this.lastAction = 'drop';

    // 硬降奖励分数
    if (dropDistance > 0) {
      this.score += dropDistance * 2;
    }

    console.log('hardDrop后，新方块位置:', this.currentPiece?.position);
    return dropDistance;
  }

  public hold(): boolean {
    if (!this.canHold || this.gameOver) return false;

    if (this.heldPiece === null) {
      this.heldPiece = this.currentPiece!.type;
      this.spawnNewPiece();
    } else {
      const temp = this.heldPiece;
      this.heldPiece = this.currentPiece!.type;
      this.currentPiece = this.createTetromino(temp);

      // 检查是否可以放置
      if (this.checkCollision(this.currentPiece)) {
        // 如果不能放置，恢复原状
        this.heldPiece = this.currentPiece.type;
        this.currentPiece = this.createTetromino(temp);
        return false;
      }
    }

    this.canHold = false;
    this.lastAction = 'hold';
    return true;
  }

  private lockPiece(): void {
    if (!this.currentPiece) return;

    console.log('=== lockPiece开始 ===');
    console.log('锁定方块:', this.currentPiece.type, '位置:', this.currentPiece.position, '形状:', this.currentPiece.shape);

    // 将当前方块锁定到棋盘
    const { shape, position, color } = this.currentPiece;

    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x]) {
          const boardX = position.x + x;
          const boardY = position.y + y;

          if (boardY >= 0 && boardY < TETRIS_CONFIG.BOARD.HEIGHT &&
              boardX >= 0 && boardX < TETRIS_CONFIG.BOARD.WIDTH) {
            console.log(`  设置棋盘位置 (${boardX},${boardY}) = ${color.toString(16)}`);
            this.board[boardY][boardX] = color;
          } else {
            console.log(`  忽略棋盘外位置 (${boardX},${boardY})`);
          }
        }
      }
    }

    // 打印锁定后的棋盘状态
    console.log('锁定后的棋盘顶部几行:');
    for (let y = 0; y < 5; y++) {
      const row = this.board[y].map(cell => cell === 0 ? '.' : 'X').join('');
      console.log(`  y=${y}: ${row}`);
    }

    // 检查并清除完整的行
    const clearResult = this.clearLines();

    // 生成新方块
    console.log('lockPiece: 生成新方块');
    this.spawnNewPiece();

    // 更新游戏状态
    this.updateGameState(clearResult);
    console.log('=== lockPiece结束 ===');
  }

  private clearLines(): ClearResult {
    const linesToClear: number[] = [];

    // 找出完整的行
    for (let y = 0; y < TETRIS_CONFIG.BOARD.HEIGHT; y++) {
      let isFull = true;
      for (let x = 0; x < TETRIS_CONFIG.BOARD.WIDTH; x++) {
        if (this.board[y][x] === 0) {
          isFull = false;
          break;
        }
      }

      if (isFull) {
        linesToClear.push(y);
      }
    }

    // 如果没有行被清除
    if (linesToClear.length === 0) {
      this.combo = 0;
      return {
        lines: [],
        isTSpin: false,
        isTSpinMini: false,
        isPerfectClear: false,
        attackPower: 0,
      };
    }

    // 移除完整的行并移动上面的行下来
    linesToClear.sort((a, b) => a - b);
    for (const line of linesToClear) {
      // 移除该行
      this.board.splice(line, 1);
      // 在顶部添加新的空行
      this.board.unshift(new Array(TETRIS_CONFIG.BOARD.WIDTH).fill(0));
    }

    // 检查是否为全清（Perfect Clear）
    const isPerfectClear = this.isBoardEmpty();

    // 检查T-spin
    const isTSpin = this.checkTSpin();
    const isTSpinMini = this.checkTSpinMini();

    // 计算攻击力
    const attackPower = this.calculateAttackPower(
      linesToClear.length,
      isTSpin,
      isTSpinMini,
      isPerfectClear
    );

    return {
      lines: linesToClear,
      isTSpin,
      isTSpinMini,
      isPerfectClear,
      attackPower,
    };
  }

  private isBoardEmpty(): boolean {
    for (let y = 0; y < TETRIS_CONFIG.BOARD.HEIGHT; y++) {
      for (let x = 0; x < TETRIS_CONFIG.BOARD.WIDTH; x++) {
        if (this.board[y][x] !== 0) {
          return false;
        }
      }
    }
    return true;
  }

  private checkTSpin(): boolean {
    if (!this.currentPiece || this.currentPiece.type !== 'T' || this.lastAction !== 'rotate') {
      return false;
    }

    // T-spin检测：检查四个角中至少有三个被占据
    const { position } = this.currentPiece;
    const corners = [
      { x: position.x, y: position.y },                     // 左上角
      { x: position.x + 2, y: position.y },                 // 右上角
      { x: position.x, y: position.y + 2 },                 // 左下角
      { x: position.x + 2, y: position.y + 2 },             // 右下角
    ];

    let occupiedCorners = 0;
    for (const corner of corners) {
      if (corner.x < 0 || corner.x >= TETRIS_CONFIG.BOARD.WIDTH ||
          corner.y < 0 || corner.y >= TETRIS_CONFIG.BOARD.HEIGHT) {
        occupiedCorners++;
      } else if (this.board[corner.y][corner.x] !== 0) {
        occupiedCorners++;
      }
    }

    return occupiedCorners >= 3;
  }

  private checkTSpinMini(): boolean {
    if (!this.currentPiece || this.currentPiece.type !== 'T' || this.lastAction !== 'rotate') {
      return false;
    }

    // T-spin mini检测（特定情况）
    const { position, rotation } = this.currentPiece;

    // 根据旋转状态检查特定的角
    let frontCorners: Position[] = [];
    let backCorners: Position[] = [];

    switch (rotation) {
      case 0: // 初始方向
        frontCorners = [
          { x: position.x, y: position.y },     // 左上
          { x: position.x + 2, y: position.y }, // 右上
        ];
        backCorners = [
          { x: position.x, y: position.y + 2 },     // 左下
          { x: position.x + 2, y: position.y + 2 }, // 右下
        ];
        break;
      case 1: // 顺时针90度
        frontCorners = [
          { x: position.x + 2, y: position.y },     // 右上
          { x: position.x + 2, y: position.y + 2 }, // 右下
        ];
        backCorners = [
          { x: position.x, y: position.y },         // 左上
          { x: position.x, y: position.y + 2 },     // 左下
        ];
        break;
      case 2: // 180度
        frontCorners = [
          { x: position.x, y: position.y + 2 },     // 左下
          { x: position.x + 2, y: position.y + 2 }, // 右下
        ];
        backCorners = [
          { x: position.x, y: position.y },         // 左上
          { x: position.x + 2, y: position.y },     // 右上
        ];
        break;
      case 3: // 逆时针90度
        frontCorners = [
          { x: position.x, y: position.y },         // 左上
          { x: position.x, y: position.y + 2 },     // 左下
        ];
        backCorners = [
          { x: position.x + 2, y: position.y },     // 右上
          { x: position.x + 2, y: position.y + 2 }, // 右下
        ];
        break;
    }

    // 检查前角是否被占据
    let frontOccupied = 0;
    for (const corner of frontCorners) {
      if (corner.x < 0 || corner.x >= TETRIS_CONFIG.BOARD.WIDTH ||
          corner.y < 0 || corner.y >= TETRIS_CONFIG.BOARD.HEIGHT) {
        frontOccupied++;
      } else if (this.board[corner.y][corner.x] !== 0) {
        frontOccupied++;
      }
    }

    // 检查后角是否被占据
    let backOccupied = 0;
    for (const corner of backCorners) {
      if (corner.x < 0 || corner.x >= TETRIS_CONFIG.BOARD.WIDTH ||
          corner.y < 0 || corner.y >= TETRIS_CONFIG.BOARD.HEIGHT) {
        backOccupied++;
      } else if (this.board[corner.y][corner.x] !== 0) {
        backOccupied++;
      }
    }

    // T-spin mini条件：前角都被占据，后角至少有一个没被占据
    return frontOccupied === 2 && backOccupied < 2;
  }

  private calculateAttackPower(
    lines: number,
    isTSpin: boolean,
    isTSpinMini: boolean,
    isPerfectClear: boolean
  ): number {
    let basePower = 0;

    // 基础攻击力
    if (isTSpin) {
      switch (lines) {
        case 0: basePower = 0; break; // T-spin without clear
        case 1: basePower = 2; break; // T-spin Single
        case 2: basePower = 4; break; // T-spin Double
        case 3: basePower = 6; break; // T-spin Triple
      }
    } else if (isTSpinMini) {
      switch (lines) {
        case 0: basePower = 0; break;
        case 1: basePower = 1; break; // T-spin Mini Single
        case 2: basePower = 2; break; // T-spin Mini Double (rare)
      }
    } else {
      switch (lines) {
        case 1: basePower = 0; break; // Single (no attack in Tetris 99)
        case 2: basePower = 1; break; // Double
        case 3: basePower = 2; break; // Triple
        case 4: basePower = 4; break; // Tetris
      }
    }

    // Perfect Clear奖励
    if (isPerfectClear) {
      basePower += 10;
    }

    // Back-to-Back奖励
    if (this.backToBack && (lines === 4 || isTSpin || (isTSpinMini && lines >= 2))) {
      basePower = Math.floor(basePower * 1.5);
    }

    // Combo奖励
    if (this.combo > 0) {
      basePower += Math.min(this.combo, 5); // 最多+5
    }

    return basePower;
  }

  private updateGameState(clearResult: ClearResult): void {
    // 更新连击
    if (clearResult.lines.length > 0) {
      this.combo++;
    } else {
      this.combo = 0;
    }

    // 更新Back-to-Back状态
    if (clearResult.lines.length === 4 || clearResult.isTSpin || clearResult.isTSpinMini) {
      this.backToBack = true;
    } else if (clearResult.lines.length > 0) {
      this.backToBack = false;
    }

    // 更新消行数
    this.lines += clearResult.lines.length;

    // 更新等级（每10行升一级）
    this.level = Math.floor(this.lines / 10) + 1;

    // 更新分数
    this.updateScore(clearResult);

    this.lastAction = 'clear';
  }

  private updateScore(clearResult: ClearResult): void {
    let points = 0;

    // 基础得分
    switch (clearResult.lines.length) {
      case 1:
        points = TETRIS_CONFIG.SCORE.SINGLE;
        break;
      case 2:
        points = TETRIS_CONFIG.SCORE.DOUBLE;
        break;
      case 3:
        points = TETRIS_CONFIG.SCORE.TRIPLE;
        break;
      case 4:
        points = TETRIS_CONFIG.SCORE.TETRIS;
        break;
    }

    // T-spin奖励
    if (clearResult.isTSpin) {
      switch (clearResult.lines.length) {
        case 1:
          points = TETRIS_CONFIG.SCORE.T_SPIN;
          break;
        case 2:
          points = TETRIS_CONFIG.SCORE.T_SPIN * 2;
          break;
        case 3:
          points = TETRIS_CONFIG.SCORE.T_SPIN * 3;
          break;
      }
    } else if (clearResult.isTSpinMini) {
      points = TETRIS_CONFIG.SCORE.T_SPIN_MINI * clearResult.lines.length;
    }

    // Back-to-Back奖励
    if (this.backToBack && (clearResult.lines.length === 4 || clearResult.isTSpin)) {
      points = Math.floor(points * TETRIS_CONFIG.SCORE.BACK_TO_BACK_MULTIPLIER);
    }

    // Combo奖励
    if (this.combo > 0) {
      points += this.combo * TETRIS_CONFIG.SCORE.COMBO_MULTIPLIER;
    }

    // 等级乘数
    points *= this.level;

    this.score += points;
  }

  private checkCollision(piece: Tetromino): boolean {
    const { shape, position } = piece;

    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x]) {
          const boardX = position.x + x;
          const boardY = position.y + y;

          // 检查边界
          if (boardX < 0 || boardX >= TETRIS_CONFIG.BOARD.WIDTH ||
              boardY >= TETRIS_CONFIG.BOARD.HEIGHT) {
            return true;
          }

          // 检查与已有方块的碰撞（只检查棋盘内的位置）
          if (boardY >= 0 && this.board[boardY][boardX] !== 0) {
            return true;
          }
        }
      }
    }

    return false;
  }

  public getGhostPiece(): Tetromino | null {
    if (!this.currentPiece || this.gameOver) return null;

    // 创建深拷贝，避免修改原始对象
    const ghost = {
      ...this.currentPiece,
      position: { ...this.currentPiece.position },
      shape: this.currentPiece.shape.map(row => [...row])
    };

    while (!this.checkCollision({ ...ghost, position: { ...ghost.position, y: ghost.position.y + 1 } })) {
      ghost.position.y++;
    }

    return ghost;
  }

  public getState(): GameState {
    return {
      board: this.board.map(row => [...row]),
      currentPiece: this.currentPiece ? {
        ...this.currentPiece,
        position: { ...this.currentPiece.position },
        shape: this.currentPiece.shape.map(row => [...row])
      } : null,
      nextPieces: [...this.nextPieces],
      heldPiece: this.heldPiece,
      canHold: this.canHold,
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      backToBack: this.backToBack,
      gameOver: this.gameOver,
      lastAction: this.lastAction,
    };
  }

  public reset(): void {
    this.board = this.createEmptyBoard();
    this.currentPiece = null;
    this.nextPieces = [];
    this.heldPiece = null;
    this.canHold = true;

    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = 0;
    this.backToBack = false;
    this.gameOver = false;
    this.lastAction = null;

    this.initializePieceBag();
    this.spawnNewPiece();
  }

  // 工具方法：获取当前下落速度（毫秒）
  public getDropSpeed(): number {
    const baseSpeed = TETRIS_CONFIG.SPEED.INITIAL;
    const levelFactor = Math.pow(TETRIS_CONFIG.SPEED.SPEED_UP_RATE, this.level - 1);
    const speed = Math.max(baseSpeed * levelFactor, TETRIS_CONFIG.SPEED.MIN);
    console.log('speed:', speed)
    return Math.floor(speed);
  }
}