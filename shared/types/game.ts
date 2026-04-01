// 游戏配置类型
export interface GameConfig {
  board: {
    width: number;
    height: number;
    visibleHeight: number;
    cellSize: number;
  };
  blocks: Record<TetrominoType, BlockConfig>;
  speed: {
    initial: number; // 初始下落速度（毫秒）
    min: number;     // 最小下落速度
    speedUpRate: number; // 每级速度提升比例
  };
  scoring: {
    single: number;
    double: number;
    triple: number;
    tetris: number;
    tSpin: number;
    tSpinMini: number;
    backToBackMultiplier: number;
    comboMultiplier: number;
  };
}

export interface BlockConfig {
  shape: number[][];
  color: number;
  spawnPosition: { x: number; y: number };
}

// 玩家状态类型
export interface PlayerState {
  id: string;
  nickname: string;
  socketId: string;
  isConnected: boolean;
  isReady: boolean;
  isSpectator: boolean;
  currentRoomId: string | null;
  stats: PlayerStats;
  lastSeen: Date;
}

export interface PlayerStats {
  gamesPlayed: number;
  gamesWon: number;
  totalScore: number;
  totalKOs: number;
  maxCombo: number;
  maxScore: number;
  playTime: number; // 秒
}

// 房间配置类型
export interface RoomConfig {
  id: string;
  name: string;
  hostPlayerId: string;
  maxPlayers: number;
  password?: string;
  isPrivate: boolean;
  gameSettings: RoomGameSettings;
}

export interface RoomGameSettings {
  startingLevel: number;
  lineClearDelay: number;
  lockDelay: number;
  garbageSpeed: number;
  allowHold: boolean;
  allowTargetChange: boolean;
  targetSelectionMode: TargetSelectionMode;
}

export type TargetSelectionMode = 'manual' | 'auto' | 'mixed';

// 游戏状态类型
export interface GameState {
  roomId: string;
  status: GameStatus;
  startTime: Date | null;
  endTime: Date | null;
  players: Map<string, PlayerGameState>;
  activePlayers: Set<string>;
  eliminatedPlayers: Set<string>;
  currentTick: number;
  attackQueue: AttackData[];
  leaderboard: RankEntry[];
}

export type GameStatus = 'not_started' | 'countdown' | 'playing' | 'paused' | 'finished';

// 方块类型
export interface Tetromino {
  type: TetrominoType;
  shape: number[][];
  position: { x: number; y: number };
  rotation: number;
  color: number;
}

export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

// 游戏板类型
export interface GameBoard {
  width: number;
  height: number;
  grid: number[][]; // 0 = 空，>0 = 方块颜色
  ghostPiece: Tetromino | null;
}

// 攻击系统类型
export interface AttackQueueItem {
  attackerId: string;
  targetId: string;
  lines: number;
  attackType: AttackType;
  delay: number; // 延迟执行（毫秒）
}

export type AttackType = 'normal' | 'combo' | 'all_clear' | 't_spin' | 'back_to_back';

// 匹配系统类型
export interface MatchmakingCriteria {
  minPlayers: number;
  maxPlayers: number;
  skillRange?: number;
  region?: string;
  gameMode: GameMode;
}

export type GameMode = 'quick_match' | 'ranked' | 'custom';

// 网络消息类型
export interface NetworkMessage<T = any> {
  type: string;
  data: T;
  timestamp: number;
  senderId?: string;
  sequence?: number;
}

// 错误类型
export interface GameError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

// 常量定义
export const GAME_CONSTANTS = {
  MAX_PLAYERS: 99,
  MIN_PLAYERS: 2,
  COUNTDOWN_SECONDS: 5,
  RECONNECT_TIMEOUT: 30000, // 30秒
  SPECTATOR_LIMIT: 10,
  CHAT_MESSAGE_LIMIT: 100,
  MAX_ROOM_NAME_LENGTH: 50,
  MAX_NICKNAME_LENGTH: 20,
} as const;

// 工具类型
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Nullable<T> = T | null;

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;