import Phaser from 'phaser';
import { GameManager } from '../systems/GameManager';

export class MainMenuScene extends Phaser.Scene {
  private gameManager!: GameManager;

  constructor() {
    super({ key: 'MainMenuScene' });
  }

  init() {
    this.gameManager = GameManager.getInstance();
  }

  create() {
    const { width, height } = this.scale;
    console.log(this.scale)
    console.log(this.scene)

    // 背景
    this.add.rectangle(0, 0, width, height, 0x1a1a2e).setOrigin(0, 0);

    // 标题
    const title = this.add.text(width / 2, height * 0.2, 'TETRIS 99', {
      fontFamily: 'Arial',
      fontSize: '64px',
      color: '#ffffff',
      stroke: '#ff0000',
      strokeThickness: 6,
      shadow: { offsetX: 4, offsetY: 4, color: '#000000', blur: 5, fill: true },
    });
    title.setOrigin(0.5);

    const subtitle = this.add.text(width / 2, height * 0.3, 'WEB EDITION', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#00ffff',
    });
    subtitle.setOrigin(0.5);

    // 按钮容器
    const buttonContainer = this.add.container(width / 2, height * 0.5);

    // 单人练习按钮
    const practiceButton = this.createButton('单人练习', 0, 0);
    practiceButton.on('pointerdown', () => {
      console.log('单人练习按钮被点击');
      console.log('切换到GameScene，参数:', { practiceMode: true });
      this.scene.start('GameScene', { practiceMode: true });
    });

    // 快速开始按钮
    const quickPlayButton = this.createButton('快速开始', 0, 70);
    quickPlayButton.on('pointerdown', () => {
      this.gameManager.startQuickMatch();
      this.scene.start('GameScene');
    });

    // 创建房间按钮
    const createRoomButton = this.createButton('创建房间', 0, 140);
    createRoomButton.on('pointerdown', () => {
      this.gameManager.createRoom();
      this.scene.start('LobbyScene');
    });

    // 加入房间按钮
    const joinRoomButton = this.createButton('加入房间', 0, 210);
    joinRoomButton.on('pointerdown', () => {
      this.scene.start('JoinRoomScene');
    });

    // 设置按钮
    const settingsButton = this.createButton('设置', 0, 280);
    settingsButton.on('pointerdown', () => {
      this.scene.start('SettingsScene');
    });

    buttonContainer.add([practiceButton, quickPlayButton, createRoomButton, joinRoomButton, settingsButton]);

    // 版本信息
    const versionText = this.add.text(width - 20, height - 20, 'v0.1.0', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#666666',
    });
    versionText.setOrigin(1, 1);

    // 在线玩家数量
    this.updateOnlinePlayers();
  }

  private createButton(text: string, x: number, y: number): Phaser.GameObjects.Container {
    const button = this.add.container(x, y);
    console.log(`创建按钮:${text}`)
    // 按钮背景
    const bg = this.add.rectangle(0, 0, 300, 50, 0x4a4a8a);
    bg.setStrokeStyle(2, 0xffffff);

    // 按钮文字
    const buttonText = this.add.text(0, 0, text, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
    });
    buttonText.setOrigin(0.5);

    button.add([bg, buttonText]);

    // 添加交互 - 只在按钮容器上添加交互
    button.setInteractive(new Phaser.Geom.Rectangle(-150, -25, 300, 50), Phaser.Geom.Rectangle.Contains);

    // 设置鼠标指针样式
    if (button.input) {
      button.input.cursor = 'pointer';
    }

    // 悬停效果 - 在按钮容器上添加
    button.on('pointerover', () => {
      bg.fillColor = 0x5a5a9a;
      bg.setStrokeStyle(2, 0x00ffff);
    });

    button.on('pointerout', () => {
      bg.fillColor = 0x4a4a8a;
      bg.setStrokeStyle(2, 0xffffff);
    });

    button.on('pointerdown', () => {
      bg.fillColor = 0x3a3a7a;
    });

    button.on('pointerup', () => {
      bg.fillColor = 0x5a5a9a;
    });

    return button;
  }

  private async updateOnlinePlayers() {
    try {
      const onlineCount = await this.gameManager.getOnlinePlayersCount();
      const { width, height } = this.scale;

      const onlineText = this.add.text(20, height - 20, `在线玩家: ${onlineCount}`, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#00ff00',
      });
    } catch (error) {
      console.error('获取在线玩家数量失败:', error);
    }
  }

  update() {
    // 可以添加一些动画效果
  }
}