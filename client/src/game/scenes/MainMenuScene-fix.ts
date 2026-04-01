// 简化的 MainMenuScene 修复文件
// 用于添加单人练习按钮

// 在 MainMenuScene.ts 中找到以下代码：
// 快速开始按钮
// const quickPlayButton = this.createButton('快速开始', 0, 0);
// quickPlayButton.on('pointerdown', () => {
//   this.gameManager.startQuickMatch();
//   this.scene.start('GameScene');
// });

// 替换为：
// 单人练习按钮
// const practiceButton = this.createButton('单人练习', 0, 0);
// practiceButton.on('pointerdown', () => {
//   this.scene.start('GameScene');
// });

// 快速开始按钮
// const quickPlayButton = this.createButton('快速开始', 0, 70);
// quickPlayButton.on('pointerdown', () => {
//   this.gameManager.startQuickMatch();
//   this.scene.start('GameScene');
// });

// 同时更新按钮容器：
// buttonContainer.add([practiceButton, quickPlayButton, createRoomButton, joinRoomButton, settingsButton]);