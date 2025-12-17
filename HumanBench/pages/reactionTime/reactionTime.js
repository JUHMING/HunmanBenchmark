// pages/reactionTime/reactionTime.js
const app = getApp();

Page({
  data: {
    state: 'ready',
    color: '#3b82f6',
    score: 0,
    bestRecord: 0,   // ✅ 新增：显示最高记录
    timeoutId: null,
  },
  
  // 高精度计时支持判断
  _startPerf: 0,
  _perfAvailable: !!(wx.getPerformance && wx.getPerformance().now),

  onLoad() {
    this.loadBestRecord(); // 进入页面时加载最高成绩
    this.startGame();
  },

  onUnload() {
    if (this.data.timeoutId) clearTimeout(this.data.timeoutId);
  },

  // ✅ 读取最高记录
  loadBestRecord() {
    const data = app.getTestData();
    const records = data.reactionTimeRecords || [];

    if (records.length > 0) {
      const best = Math.min(...records.map(r => r.score)); // Reaction Time 越小越好
      this.setData({ bestRecord: best });
    }
  },

  startGame() {
    if (this.data.timeoutId) clearTimeout(this.data.timeoutId);
    this.setData({
      state: 'ready',
      color: '#3b82f6',
      score: 0,
      timeoutId: null
    });
    this._startPerf = 0;
  },

  handleTap() {
    const s = this.data.state;
    if (s === 'ready') this.setWaitState();
    else if (s === 'wait') this.endGame(0);
    else if (s === 'go') this.calculateScore();
  },

  setWaitState() {
    const randomDelay = Math.random() * 4000 + 1000;
    this.setData({ state: 'wait', color: '#666666' });

    const timeoutId = setTimeout(() => {
      this.setGoState();
    }, randomDelay);

    this.setData({ timeoutId });
  },

  // 关键逻辑：先记录时间，再渲染 UI
  setGoState() {
    const perf = this._perfAvailable ? wx.getPerformance() : null;
    this._startPerf = perf ? perf.now() : Date.now();

    this.setData({
      state: 'go',
      color: '#4caf50',
      timeoutId: null
    });
  },

  calculateScore() {
    let now = this._perfAvailable ? wx.getPerformance().now() : Date.now();
    let diff = now - this._startPerf;

    if (diff > 100000) diff /= 1000; // 微秒→毫秒

    const reactionMs = Math.round(diff);
    this.endGame(reactionMs);
  },

  endGame(finalScore) {
    if (this.data.timeoutId) clearTimeout(this.data.timeoutId);

    this.setData({
      state: 'result',
      color: '#3b82f6',
      score: finalScore
    });

    // ✅ 保存成绩（只保存有效值）
    if (finalScore > 0) {
      app.saveTestData('reactionTime', finalScore);
      this.loadBestRecord(); // ✅ 更新最高记录
    }
  },

  backToHome() {
    wx.navigateBack({
      delta: 1,
      fail() {
        wx.switchTab({ url: '/pages/index/index' });
      }
    });
  }
});
