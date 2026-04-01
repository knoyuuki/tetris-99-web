import { TetrisGame, ClearResult } from './TetrisGame';

export type AttackType = 'normal' | 'combo' | 'all_clear' | 't_spin' | 'back_to_back';
export type TargetType = 'random' | 'attackers' | 'k.o.s' | 'badges';

export interface AttackData {
  attackerId: string;
  targetId: string;
  lines: number;
  attackType: AttackType;
  timestamp: number;
  power: number;
}

export interface PlayerStats {
  playerId: string;
  nickname: string;
  score: number;
  lines: number;
  level: number;
  combo: number;
  badges: number;
  kOs: number;
  attacksSent: number;
  attacksReceived: number;
  isAlive: boolean;
  rank: number;
}

export interface TargetInfo {
  playerId: string;
  nickname: string;
  targetType: TargetType;
  priority: number;
}

export class AttackSystem {
  private attacks: AttackData[] = [];
  private playerStats: Map<string, PlayerStats> = new Map();
  private targetSelection: TargetType = 'random';
  private manualTarget: string | null = null;

  constructor() {
    // 初始化攻击队列
    this.attacks = [];
  }

  public processClearResult(
    playerId: string,
    clearResult: ClearResult,
    gameState: any
  ): AttackData | null {
    if (clearResult.attackPower === 0) {
      return null;
    }

    // 确定攻击类型
    let attackType: AttackType = 'normal';
    if (clearResult.isPerfectClear) {
      attackType = 'all_clear';
    } else if (clearResult.isTSpin) {
      attackType = 't_spin';
    } else if (gameState.backToBack) {
      attackType = 'back_to_back';
    } else if (gameState.combo > 1) {
      attackType = 'combo';
    }

    // 选择目标
    const targetId = this.selectTarget(playerId);

    if (!targetId) {
      return null;
    }

    const attack: AttackData = {
      attackerId: playerId,
      targetId,
      lines: clearResult.lines.length,
      attackType,
      timestamp: Date.now(),
      power: clearResult.attackPower,
    };

    this.attacks.push(attack);
    this.updatePlayerStats(playerId, targetId, attack);

    return attack;
  }

  private selectTarget(playerId: string): string | null {
    // 如果设置了手动目标，优先使用
    if (this.manualTarget && this.isPlayerAlive(this.manualTarget)) {
      return this.manualTarget;
    }

    const alivePlayers = Array.from(this.playerStats.values())
      .filter(p => p.isAlive && p.playerId !== playerId);

    if (alivePlayers.length === 0) {
      return null;
    }

    switch (this.targetSelection) {
      case 'random':
        return this.selectRandomTarget(alivePlayers);

      case 'attackers':
        return this.selectAttackersTarget(playerId, alivePlayers);

      case 'k.o.s':
        return this.selectKOsTarget(alivePlayers);

      case 'badges':
        return this.selectBadgesTarget(alivePlayers);

      default:
        return this.selectRandomTarget(alivePlayers);
    }
  }

  private selectRandomTarget(alivePlayers: PlayerStats[]): string {
    const randomIndex = Math.floor(Math.random() * alivePlayers.length);
    return alivePlayers[randomIndex].playerId;
  }

  private selectAttackersTarget(playerId: string, alivePlayers: PlayerStats[]): string {
    // 找出最近攻击过当前玩家的玩家
    const recentAttacks = this.attacks
      .filter(a => a.targetId === playerId)
      .sort((a, b) => b.timestamp - a.timestamp);

    if (recentAttacks.length > 0) {
      const recentAttacker = recentAttacks[0].attackerId;
      if (this.isPlayerAlive(recentAttacker) && recentAttacker !== playerId) {
        return recentAttacker;
      }
    }

    // 如果没有找到攻击者，回退到随机选择
    return this.selectRandomTarget(alivePlayers);
  }

  private selectKOsTarget(alivePlayers: PlayerStats[]): string {
    // 选择K.O.数最多的玩家
    const sortedByKOs = [...alivePlayers].sort((a, b) => b.kOs - a.kOs);
    return sortedByKOs[0].playerId;
  }

  private selectBadgesTarget(alivePlayers: PlayerStats[]): string {
    // 选择徽章数最多的玩家
    const sortedByBadges = [...alivePlayers].sort((a, b) => b.badges - a.badges);
    return sortedByBadges[0].playerId;
  }

  private updatePlayerStats(attackerId: string, targetId: string, attack: AttackData): void {
    // 更新攻击者统计
    const attackerStats = this.playerStats.get(attackerId);
    if (attackerStats) {
      attackerStats.attacksSent++;
      attackerStats.badges += this.calculateBadgeGain(attack);
    }

    // 更新目标统计
    const targetStats = this.playerStats.get(targetId);
    if (targetStats) {
      targetStats.attacksReceived += attack.power;

      // 检查是否被淘汰
      if (this.shouldBeKOd(targetStats, attack)) {
        targetStats.isAlive = false;
        if (attackerStats) {
          attackerStats.kOs++;
        }
      }
    }
  }

  private calculateBadgeGain(attack: AttackData): number {
    // 根据攻击类型计算徽章获得
    switch (attack.attackType) {
      case 't_spin':
        return attack.lines; // T-spin获得与行数相等的徽章
      case 'all_clear':
        return 10; // 全清获得10个徽章
      case 'back_to_back':
        return Math.floor(attack.power / 2);
      default:
        return Math.floor(attack.power / 4);
    }
  }

  private shouldBeKOd(playerStats: PlayerStats, attack: AttackData): boolean {
    // 简化的淘汰逻辑：累计受到一定攻击后淘汰
    const attackThreshold = 10 + playerStats.level * 2;
    return playerStats.attacksReceived >= attackThreshold;
  }

  public setTargetSelection(type: TargetType): void {
    this.targetSelection = type;
    this.manualTarget = null; // 切换目标模式时清除手动目标
  }

  public setManualTarget(playerId: string): void {
    if (this.isPlayerAlive(playerId)) {
      this.manualTarget = playerId;
    }
  }

  public addPlayer(playerId: string, nickname: string): void {
    this.playerStats.set(playerId, {
      playerId,
      nickname,
      score: 0,
      lines: 0,
      level: 1,
      combo: 0,
      badges: 0,
      kOs: 0,
      attacksSent: 0,
      attacksReceived: 0,
      isAlive: true,
      rank: 1,
    });
  }

  public removePlayer(playerId: string): void {
    this.playerStats.delete(playerId);
  }

  public updatePlayerGameState(playerId: string, gameState: any): void {
    const stats = this.playerStats.get(playerId);
    if (stats) {
      stats.score = gameState.score;
      stats.lines = gameState.lines;
      stats.level = gameState.level;
      stats.combo = gameState.combo;
    }
  }

  public getPlayerStats(playerId: string): PlayerStats | undefined {
    return this.playerStats.get(playerId);
  }

  public getAllPlayerStats(): PlayerStats[] {
    return Array.from(this.playerStats.values());
  }

  public getAlivePlayers(): PlayerStats[] {
    return Array.from(this.playerStats.values()).filter(p => p.isAlive);
  }

  public getRankings(): PlayerStats[] {
    const players = Array.from(this.playerStats.values());

    // 排序：存活 > 分数 > K.O.数 > 徽章数
    return players.sort((a, b) => {
      // 存活玩家排在前面
      if (a.isAlive !== b.isAlive) {
        return a.isAlive ? -1 : 1;
      }

      // 按分数排序
      if (a.score !== b.score) {
        return b.score - a.score;
      }

      // 按K.O.数排序
      if (a.kOs !== b.kOs) {
        return b.kOs - a.kOs;
      }

      // 按徽章数排序
      return b.badges - a.badges;
    }).map((player, index) => ({
      ...player,
      rank: index + 1,
    }));
  }

  public getAttackQueue(): AttackData[] {
    return [...this.attacks];
  }

  public clearOldAttacks(maxAge: number = 30000): void {
    const now = Date.now();
    this.attacks = this.attacks.filter(attack => now - attack.timestamp < maxAge);
  }

  public getTargetSuggestions(playerId: string): TargetInfo[] {
    const alivePlayers = this.getAlivePlayers().filter(p => p.playerId !== playerId);
    const suggestions: TargetInfo[] = [];

    // 随机目标
    suggestions.push({
      playerId: 'random',
      nickname: '随机',
      targetType: 'random',
      priority: 1,
    });

    // 攻击者目标
    const recentAttackers = this.getRecentAttackers(playerId);
    if (recentAttackers.length > 0) {
      suggestions.push({
        playerId: 'attackers',
        nickname: '攻击者',
        targetType: 'attackers',
        priority: 2,
      });
    }

    // K.O.s目标
    const topKOs = alivePlayers.sort((a, b) => b.kOs - a.kOs).slice(0, 3);
    topKOs.forEach((player, index) => {
      suggestions.push({
        playerId: player.playerId,
        nickname: player.nickname,
        targetType: 'k.o.s',
        priority: 3 + index,
      });
    });

    // 徽章目标
    const topBadges = alivePlayers.sort((a, b) => b.badges - a.badges).slice(0, 3);
    topBadges.forEach((player, index) => {
      suggestions.push({
        playerId: player.playerId,
        nickname: player.nickname,
        targetType: 'badges',
        priority: 6 + index,
      });
    });

    return suggestions.sort((a, b) => a.priority - b.priority);
  }

  private getRecentAttackers(playerId: string): string[] {
    const now = Date.now();
    const recentAttacks = this.attacks
      .filter(a => a.targetId === playerId && now - a.timestamp < 10000)
      .map(a => a.attackerId);

    return [...new Set(recentAttacks)]; // 去重
  }

  private isPlayerAlive(playerId: string): boolean {
    const stats = this.playerStats.get(playerId);
    return stats ? stats.isAlive : false;
  }

  public reset(): void {
    this.attacks = [];
    this.playerStats.clear();
    this.targetSelection = 'random';
    this.manualTarget = null;
  }

  // 计算攻击延迟（垃圾行到达时间）
  public calculateAttackDelay(attackPower: number, distance: number = 1): number {
    // 基础延迟 + 攻击力影响 + 距离影响
    const baseDelay = 1000; // 1秒基础延迟
    const powerFactor = Math.max(1, 10 - attackPower); // 攻击力越高延迟越短
    const distanceFactor = distance * 200; // 每距离单位增加200ms

    return baseDelay + (powerFactor * 100) + distanceFactor;
  }

  // 计算垃圾行模式
  public calculateGarbagePattern(attackPower: number): number[][] {
    const pattern: number[][] = [];
    const holes = Math.min(attackPower - 1, TETRIS_CONFIG.BOARD.WIDTH - 1);

    // 创建一行垃圾行
    const row = new Array(TETRIS_CONFIG.BOARD.WIDTH).fill(1); // 1表示垃圾块

    // 随机创建空洞
    const holePositions: number[] = [];
    while (holePositions.length < holes) {
      const pos = Math.floor(Math.random() * TETRIS_CONFIG.BOARD.WIDTH);
      if (!holePositions.includes(pos)) {
        holePositions.push(pos);
      }
    }

    // 设置空洞
    holePositions.forEach(pos => {
      row[pos] = 0;
    });

    // 添加多行垃圾（根据攻击力）
    for (let i = 0; i < attackPower; i++) {
      pattern.push([...row]);
    }

    return pattern;
  }
}