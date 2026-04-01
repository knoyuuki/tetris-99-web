import { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

import { GameRoom } from '../rooms/GameRoom';
import { Matchmaker } from '../matchmaking/Matchmaker';
import { Player } from '../models/Player';
import { logger } from '../utils/logger';
import { GameEvents, ServerEvents } from '../types/events';

export class GameServer {
  private static instance: GameServer;
  private io!: Server;
  private redis!: Redis;
  private rooms: Map<string, GameRoom> = new Map();
  private players: Map<string, Player> = new Map();
  private matchmaker: Matchmaker;

  private constructor() {
    this.matchmaker = new Matchmaker();
  }

  public static getInstance(): GameServer {
    if (!GameServer.instance) {
      GameServer.instance = new GameServer();
    }
    return GameServer.instance;
  }

  public async initialize(io: Server): Promise<void> {
    this.io = io;

    // 初始化Redis连接
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
    });

    // 监听Redis连接状态
    this.redis.on('connect', () => {
      logger.info('✅ Redis connected successfully');
    });

    this.redis.on('error', (err) => {
      logger.error('❌ Redis connection error:', err);
    });

    // 设置Socket.IO事件监听
    this.setupSocketHandlers();

    logger.info('🎮 Game server initialized');
  }

  private setupSocketHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      logger.info(`🔌 New connection: ${socket.id}`);

      // 玩家认证
      socket.on(GameEvents.PLAYER_AUTHENTICATE, async (data: { playerId?: string; nickname: string }) => {
        await this.handlePlayerAuthentication(socket, data);
      });

      // 快速匹配
      socket.on(GameEvents.QUICK_MATCH, async () => {
        await this.handleQuickMatch(socket);
      });

      // 创建房间
      socket.on(GameEvents.CREATE_ROOM, async (data: { roomName?: string; maxPlayers?: number }) => {
        await this.handleCreateRoom(socket, data);
      });

      // 加入房间
      socket.on(GameEvents.JOIN_ROOM, async (data: { roomId: string }) => {
        await this.handleJoinRoom(socket, data);
      });

      // 离开房间
      socket.on(GameEvents.LEAVE_ROOM, async () => {
        await this.handleLeaveRoom(socket);
      });

      // 游戏操作
      socket.on(GameEvents.GAME_MOVE, (data: any) => {
        this.handleGameMove(socket, data);
      });

      socket.on(GameEvents.GAME_ROTATE, (data: any) => {
        this.handleGameRotate(socket, data);
      });

      socket.on(GameEvents.GAME_DROP, (data: any) => {
        this.handleGameDrop(socket, data);
      });

      // 断开连接
      socket.on('disconnect', async () => {
        await this.handleDisconnect(socket);
      });

      // 错误处理
      socket.on('error', (error) => {
        logger.error(`Socket error for ${socket.id}:`, error);
      });
    });
  }

  private async handlePlayerAuthentication(socket: Socket, data: { playerId?: string; nickname: string }): Promise<void> {
    try {
      let player: Player;

      if (data.playerId && this.players.has(data.playerId)) {
        // 重新连接
        player = this.players.get(data.playerId)!;
        player.socketId = socket.id;
        player.isConnected = true;
        logger.info(`🔄 Player reconnected: ${player.id} (${player.nickname})`);
      } else {
        // 新玩家
        player = new Player({
          id: data.playerId || uuidv4(),
          nickname: data.nickname,
          socketId: socket.id,
        });
        this.players.set(player.id, player);
        logger.info(`👤 New player registered: ${player.id} (${player.nickname})`);
      }

      // 保存玩家信息到Redis
      await this.redis.hset(`player:${player.id}`, {
        id: player.id,
        nickname: player.nickname,
        socketId: player.socketId,
        isConnected: player.isConnected ? '1' : '0',
        lastSeen: new Date().toISOString(),
      });

      // 发送认证成功响应
      socket.emit(ServerEvents.PLAYER_AUTHENTICATED, {
        playerId: player.id,
        nickname: player.nickname,
      });

      // 更新在线玩家计数
      await this.updateOnlinePlayersCount();

    } catch (error) {
      logger.error('Authentication error:', error);
      socket.emit(ServerEvents.ERROR, {
        code: 'AUTH_ERROR',
        message: 'Authentication failed',
      });
    }
  }

  private async handleQuickMatch(socket: Socket): Promise<void> {
    try {
      const player = this.getPlayerBySocketId(socket.id);
      if (!player) {
        socket.emit(ServerEvents.ERROR, {
          code: 'PLAYER_NOT_FOUND',
          message: 'Player not authenticated',
        });
        return;
      }

      const room = await this.matchmaker.findOrCreateRoom(player);
      await this.joinPlayerToRoom(player, room);

      socket.emit(ServerEvents.ROOM_JOINED, {
        roomId: room.id,
        players: room.getPlayersInfo(),
      });

    } catch (error) {
      logger.error('Quick match error:', error);
      socket.emit(ServerEvents.ERROR, {
        code: 'MATCHMAKING_ERROR',
        message: 'Failed to find match',
      });
    }
  }

  private async handleCreateRoom(socket: Socket, data: { roomName?: string; maxPlayers?: number }): Promise<void> {
    try {
      const player = this.getPlayerBySocketId(socket.id);
      if (!player) {
        socket.emit(ServerEvents.ERROR, {
          code: 'PLAYER_NOT_FOUND',
          message: 'Player not authenticated',
        });
        return;
      }

      const room = new GameRoom({
        id: uuidv4(),
        name: data.roomName || `Room-${Date.now()}`,
        maxPlayers: data.maxPlayers || 99,
        hostPlayerId: player.id,
      });

      this.rooms.set(room.id, room);
      await this.joinPlayerToRoom(player, room);

      socket.emit(ServerEvents.ROOM_CREATED, {
        roomId: room.id,
        roomName: room.name,
        players: room.getPlayersInfo(),
      });

    } catch (error) {
      logger.error('Create room error:', error);
      socket.emit(ServerEvents.ERROR, {
        code: 'ROOM_CREATION_ERROR',
        message: 'Failed to create room',
      });
    }
  }

  private async handleJoinRoom(socket: Socket, data: { roomId: string }): Promise<void> {
    try {
      const player = this.getPlayerBySocketId(socket.id);
      if (!player) {
        socket.emit(ServerEvents.ERROR, {
          code: 'PLAYER_NOT_FOUND',
          message: 'Player not authenticated',
        });
        return;
      }

      const room = this.rooms.get(data.roomId);
      if (!room) {
        socket.emit(ServerEvents.ERROR, {
          code: 'ROOM_NOT_FOUND',
          message: 'Room not found',
        });
        return;
      }

      await this.joinPlayerToRoom(player, room);

      socket.emit(ServerEvents.ROOM_JOINED, {
        roomId: room.id,
        players: room.getPlayersInfo(),
      });

    } catch (error) {
      logger.error('Join room error:', error);
      socket.emit(ServerEvents.ERROR, {
        code: 'ROOM_JOIN_ERROR',
        message: 'Failed to join room',
      });
    }
  }

  private async handleLeaveRoom(socket: Socket): Promise<void> {
    try {
      const player = this.getPlayerBySocketId(socket.id);
      if (!player) return;

      const room = this.getRoomByPlayerId(player.id);
      if (!room) return;

      await room.removePlayer(player.id);

      // 如果房间为空，清理房间
      if (room.getPlayerCount() === 0) {
        this.rooms.delete(room.id);
        logger.info(`🗑️ Room ${room.id} removed (empty)`);
      }

      socket.emit(ServerEvents.ROOM_LEFT, { roomId: room.id });

    } catch (error) {
      logger.error('Leave room error:', error);
    }
  }

  private handleGameMove(socket: Socket, data: any): void {
    const player = this.getPlayerBySocketId(socket.id);
    if (!player) return;

    const room = this.getRoomByPlayerId(player.id);
    if (!room) return;

    room.handlePlayerMove(player.id, data);
  }

  private handleGameRotate(socket: Socket, data: any): void {
    const player = this.getPlayerBySocketId(socket.id);
    if (!player) return;

    const room = this.getRoomByPlayerId(player.id);
    if (!room) return;

    room.handlePlayerRotate(player.id, data);
  }

  private handleGameDrop(socket: Socket, data: any): void {
    const player = this.getPlayerBySocketId(socket.id);
    if (!player) return;

    const room = this.getRoomByPlayerId(player.id);
    if (!room) return;

    room.handlePlayerDrop(player.id, data);
  }

  private async handleDisconnect(socket: Socket): Promise<void> {
    try {
      const player = this.getPlayerBySocketId(socket.id);
      if (!player) return;

      player.isConnected = false;
      player.lastSeen = new Date();

      // 更新Redis中的玩家状态
      await this.redis.hset(`player:${player.id}`, {
        isConnected: '0',
        lastSeen: player.lastSeen.toISOString(),
      });

      // 从房间中移除玩家
      const room = this.getRoomByPlayerId(player.id);
      if (room) {
        await room.handlePlayerDisconnect(player.id);
      }

      // 更新在线玩家计数
      await this.updateOnlinePlayersCount();

      logger.info(`🔌 Player disconnected: ${player.id} (${player.nickname})`);

    } catch (error) {
      logger.error('Disconnect handling error:', error);
    }
  }

  private async joinPlayerToRoom(player: Player, room: GameRoom): Promise<void> {
    await room.addPlayer(player);
    player.currentRoomId = room.id;

    // 加入Socket.IO房间
    const socket = this.io.sockets.sockets.get(player.socketId);
    if (socket) {
      socket.join(room.id);
    }

    // 广播玩家加入消息
    this.io.to(room.id).emit(ServerEvents.PLAYER_JOINED, {
      playerId: player.id,
      nickname: player.nickname,
      roomId: room.id,
    });

    logger.info(`🎮 Player ${player.id} joined room ${room.id}`);
  }

  private async updateOnlinePlayersCount(): Promise<void> {
    const connectedPlayers = Array.from(this.players.values()).filter(p => p.isConnected);
    await this.redis.set('online_players_count', connectedPlayers.length.toString());
  }

  private getPlayerBySocketId(socketId: string): Player | undefined {
    return Array.from(this.players.values()).find(player => player.socketId === socketId);
  }

  private getRoomByPlayerId(playerId: string): GameRoom | undefined {
    return Array.from(this.rooms.values()).find(room => room.hasPlayer(playerId));
  }

  public getStats(): any {
    return {
      server: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
      },
      players: {
        total: this.players.size,
        connected: Array.from(this.players.values()).filter(p => p.isConnected).length,
      },
      rooms: {
        total: this.rooms.size,
        details: Array.from(this.rooms.values()).map(room => ({
          id: room.id,
          name: room.name,
          playerCount: room.getPlayerCount(),
          maxPlayers: room.maxPlayers,
          status: room.status,
        })),
      },
      matchmaker: this.matchmaker.getStats(),
    };
  }

  public async shutdown(): Promise<void> {
    logger.info('🛑 Shutting down game server...');

    // 保存所有玩家状态
    for (const player of this.players.values()) {
      await this.redis.hset(`player:${player.id}`, {
        isConnected: '0',
        lastSeen: new Date().toISOString(),
      });
    }

    // 关闭所有房间
    for (const room of this.rooms.values()) {
      await room.shutdown();
    }

    // 关闭Redis连接
    if (this.redis) {
      await this.redis.quit();
    }

    logger.info('✅ Game server shutdown complete');
  }
}