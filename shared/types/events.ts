// 客户端发送到服务器的事件
export enum GameEvents {
  // 玩家相关
  PLAYER_AUTHENTICATE = 'player:authenticate',
  PLAYER_READY = 'player:ready',
  PLAYER_SPECTATE = 'player:spectate',

  // 房间相关
  QUICK_MATCH = 'room:quick_match',
  CREATE_ROOM = 'room:create',
  JOIN_ROOM = 'room:join',
  LEAVE_ROOM = 'room:leave',
  START_GAME = 'room:start_game',
  ROOM_SETTINGS = 'room:settings',

  // 游戏操作
  GAME_MOVE = 'game:move',
  GAME_ROTATE = 'game:rotate',
  GAME_DROP = 'game:drop',
  GAME_HOLD = 'game:hold',
  GAME_TARGET = 'game:target',
  GAME_PAUSE = 'game:pause',
  GAME_RESUME = 'game:resume',

  // 聊天
  CHAT_MESSAGE = 'chat:message',
}

// 服务器发送到客户端的事件
export enum ServerEvents {
  // 连接相关
  CONNECTED = 'connected',
  ERROR = 'error',

  // 玩家相关
  PLAYER_AUTHENTICATED = 'player:authenticated',
  PLAYER_JOINED = 'player:joined',
  PLAYER_LEFT = 'player:left',
  PLAYER_READY_CHANGED = 'player:ready_changed',
  PLAYER_DISCONNECTED = 'player:disconnected',
  PLAYER_RECONNECTED = 'player:reconnected',

  // 房间相关
  ROOM_CREATED = 'room:created',
  ROOM_JOINED = 'room:joined',
  ROOM_LEFT = 'room:left',
  ROOM_UPDATED = 'room:updated',
  ROOM_PLAYERS_UPDATED = 'room:players_updated',
  ROOM_GAME_STARTING = 'room:game_starting',
  ROOM_GAME_STARTED = 'room:game_started',
  ROOM_GAME_ENDED = 'room:game_ended',

  // 游戏状态
  GAME_STATE_UPDATE = 'game:state_update',
  GAME_PIECE_SPAWNED = 'game:piece_spawned',
  GAME_LINES_CLEARED = 'game:lines_cleared',
  GAME_ATTACK_SENT = 'game:attack_sent',
  GAME_ATTACK_RECEIVED = 'game:attack_received',
  GAME_TARGET_CHANGED = 'game:target_changed',
  GAME_KO = 'game:ko',
  GAME_RANK_UPDATE = 'game:rank_update',
  GAME_OVER = 'game:over',

  // 聊天
  CHAT_MESSAGE = 'chat:message',
  SYSTEM_MESSAGE = 'system:message',
}

// 事件数据类型定义
export interface PlayerAuthData {
  playerId?: string;
  nickname: string;
}

export interface RoomCreateData {
  roomName?: string;
  maxPlayers?: number;
  password?: string;
}

export interface RoomJoinData {
  roomId: string;
  password?: string;
}

export interface GameMoveData {
  direction: 'left' | 'right' | 'down';
  instant?: boolean;
}

export interface GameRotateData {
  direction: 'cw' | 'ccw'; // 顺时针/逆时针
}

export interface GameDropData {
  hardDrop?: boolean;
}

export interface GameTargetData {
  targetPlayerId: string;
  targetType: 'random' | 'attackers' | 'k.o.s' | 'badges';
}

export interface ChatMessageData {
  message: string;
  timestamp: number;
}

// 服务器响应类型
export interface ServerResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// 游戏状态类型
export interface PlayerGameState {
  playerId: string;
  nickname: string;
  score: number;
  lines: number;
  level: number;
  combo: number;
  badges: number;
  kOs: number;
  target: string | null;
  board: number[][];
  currentPiece: PieceData | null;
  nextPieces: PieceData[];
  heldPiece: PieceData | null;
  isAlive: boolean;
  rank: number;
}

export interface PieceData {
  type: TetrominoType;
  shape: number[][];
  position: { x: number; y: number };
  rotation: number;
  color: number;
}

export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export interface RoomState {
  roomId: string;
  name: string;
  hostPlayerId: string;
  players: PlayerInfo[];
  maxPlayers: number;
  status: RoomStatus;
  gameSettings: GameSettings;
}

export interface PlayerInfo {
  id: string;
  nickname: string;
  isReady: boolean;
  isHost: boolean;
  isSpectator: boolean;
}

export type RoomStatus = 'waiting' | 'starting' | 'playing' | 'finished';

export interface GameSettings {
  startingLevel: number;
  lineClearDelay: number;
  lockDelay: number;
  garbageSpeed: number;
  allowHold: boolean;
  allowTargetChange: boolean;
}

// 攻击系统类型
export interface AttackData {
  attackerId: string;
  targetId: string;
  lines: number;
  attackType: AttackType;
  timestamp: number;
}

export type AttackType = 'normal' | 'combo' | 'all_clear' | 't_spin' | 'back_to_back';

// 排行榜类型
export interface RankEntry {
  playerId: string;
  nickname: string;
  score: number;
  kOs: number;
  badges: number;
  rank: number;
  isAlive: boolean;
}