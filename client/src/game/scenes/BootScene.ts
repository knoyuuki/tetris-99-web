import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // 显示加载进度
    const { width, height } = this.scale;

    // 创建进度条背景
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    // 加载文本
    const loadingText = this.make.text({
      x: width / 2,
      y: height / 2 - 50,
      text: '加载中...',
      style: {
        font: '20px monospace',
        color: '#ffffff',
      },
    });
    loadingText.setOrigin(0.5, 0.5);

    const percentText = this.make.text({
      x: width / 2,
      y: height / 2,
      text: '0%',
      style: {
        font: '18px monospace',
        color: '#ffffff',
      },
    });
    percentText.setOrigin(0.5, 0.5);

    const assetText = this.make.text({
      x: width / 2,
      y: height / 2 + 50,
      text: '',
      style: {
        font: '18px monospace',
        color: '#ffffff',
      },
    });
    assetText.setOrigin(0.5, 0.5);

    // 监听加载进度
    this.load.on('progress', (value: number) => {
      percentText.setText(`${Math.floor(value * 100)}%`);
      progressBar.clear();
      progressBar.fillStyle(0xffffff, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('fileprogress', (file: Phaser.Loader.File) => {
      assetText.setText(`加载资源: ${file.key}`);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
      assetText.destroy();

      // 加载完成后切换到主菜单场景
      this.scene.start('MainMenuScene');
    });

    // 预加载游戏资源
    this.loadAssets();
  }

  private loadAssets() {
    // 注意：由于资源文件不存在，我们简化资源加载
    // 游戏主要使用图形绘制而不是纹理，所以这些资源不是必需的

    console.log('BootScene: 简化资源加载，使用图形绘制替代纹理');

    // 可以加载一些基本的占位符资源，或者完全跳过
    // 这里我们只加载一个简单的占位符图像用于测试
    // 在实际项目中，应该创建相应的资源文件

    // 加载一个简单的占位符（使用Vite的public目录中的现有图标）
    this.load.image('placeholder', '/favicon.svg');

    // 或者完全跳过图像加载，只使用图形绘制
    // 游戏中的方块是使用Graphics绘制的，不是纹理

    // 设置一个简短的超时，模拟资源加载完成
    setTimeout(() => {
      if (this.load.isLoading()) {
        console.log('BootScene: 资源加载超时，强制完成');
        this.load.emit('complete');
      }
    }, 100);
  }

  create() {
    // 启动游戏
    console.log('BootScene: 游戏启动完成');
  }
}