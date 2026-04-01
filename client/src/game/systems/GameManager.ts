import { io, Socket } from 'socket.io-client';

export class GameManager {
  private static instance: GameManager;
  private socket: Socket | null = null;
  private isConnected: boolean = false;

  private constructor() {
    // 私有构造函数，确保单例
  }

  public static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  public async initialize(): Promise<void> {
    if (this.socket) {
      console.warn('GameManager already initialized');
      return;
    }

    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000';

    this.socket = io(serverUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.setupEventListeners();

    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not initialized'));
        return;
      }

      this.socket.on('connect', () => {
        console.log('✅ Connected to game server');
        this.isConnected = true;
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Connection error:', error);
        reject(error);
      });

      // 设置连接超时
      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('Connection timeout'));
        }
      }, 10000);
    });
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    // 连接事件
    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Disconnected from server:', reason);
      this.isConnected = false;
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`🔄 Reconnected after ${attemptNumber} attempts`);
      this.isConnected = true;
    });

    // 测试ping/pong
    this.socket.on('pong', (data) => {
      console.log('Pong received:', data);
    });
  }

  // 测试连接
  public ping(): void {
    if (!this.socket || !this.isConnected) return;
    this.socket.emit('ping', { timestamp: Date.now() });
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  // 游戏控制方法
  public movePiece(direction: 'left' | 'right' | 'down'): void {
    if (!this.socket || !this.isConnected) return;

    console.log(`Moving piece: ${direction}`);
    this.socket.emit('move_piece', { direction });
  }

  public rotatePiece(direction: 'cw' | 'ccw'): void {
    if (!this.socket || !this.isConnected) return;

    console.log(`Rotating piece: ${direction}`);
    this.socket.emit('rotate_piece', { direction });
  }

  public dropPiece(hardDrop: boolean): void {
    if (!this.socket || !this.isConnected) return;

    console.log(`Dropping piece: hardDrop=${hardDrop}`);
    this.socket.emit('drop_piece', { hardDrop });
  }

  public holdPiece(): void {
    if (!this.socket || !this.isConnected) return;

    console.log('Holding piece');
    this.socket.emit('hold_piece');
  }

  // 游戏匹配和房间管理
  public startQuickMatch(): void {
    if (!this.socket || !this.isConnected) {
      console.warn('Cannot start quick match: not connected to server');
      return;
    }

    console.log('Starting quick match');
    this.socket.emit('quick_match');
  }

  public createRoom(): void {
    if (!this.socket || !this.isConnected) {
      console.warn('Cannot create room: not connected to server');
      return;
    }

    console.log('Creating room');
    this.socket.emit('create_room');
  }

  public async getOnlinePlayersCount(): Promise<number> {
    if (!this.socket || !this.isConnected) {
      console.warn('Cannot get online players count: not connected to server');
      return 0;
    }

    return new Promise((resolve) => {
      // 发送请求获取在线玩家数量
      this.socket!.emit('get_online_players', (response: { count: number }) => {
        resolve(response.count || 0);
      });

      // 设置超时
      setTimeout(() => {
        resolve(0);
      }, 5000);
    });
  }
}