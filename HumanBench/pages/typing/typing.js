// pages/typing/typing.js
const TextPool = require('../../data/pool.js'); // 引入题库

const TEST_DURATION = 60;

Page({
  data: {
    // 数据源
    currentArticle: null, // 存储完整的文章对象（含作者等）
    targetText: '',
    
    // 输入状态
    typedText: '',       // input的真实值
    charStatuses: [],    // 核心数组：存储每个字符的状态 'correct', 'error', 'pending', 'current'
    
    // 游戏状态
    isRunning: false,
    isFinished: false,
    inputFocus: false,
    
    // 统计
    timer: null,
    timeLeft: TEST_DURATION,
    WPM: 0,
    accuracy: 100,
    finalWPM: 0
  },

  onLoad() {
    this.resetTest();
  },

  onUnload() {
    this.stopTimer();
  },

  /**
   * 重置/初始化
   */
  resetTest() {
    this.stopTimer();
    
    // 从题库获取数据
    const article = TextPool.getRandomArticle();
    
    // 初始化字符状态数组
    // 默认全都是 'pending'
    const initialStatuses = article.text.split('').map(() => 'pending');

    this.setData({
      currentArticle: article,
      targetText: article.text,
      typedText: '',
      charStatuses: initialStatuses, 
      isRunning: false,
      isFinished: false,
      inputFocus: false,
      timeLeft: TEST_DURATION,
      WPM: 0,
      accuracy: 100,
      finalWPM: 0
    });
  },

  /**
   * 开始逻辑
   */
  startTest() {
    if (this.data.isRunning || this.data.isFinished) return;

    this.setData({
      isRunning: true,
      inputFocus: true,
      startTime: Date.now()
    });
    this.startTimer();
  },

  startTimer() {
    this.data.timer = setInterval(() => {
      let timeLeft = this.data.timeLeft - 1;
      if (timeLeft < 0) {
        this.finishTest();
        return;
      }
      this.setData({ timeLeft });
      // 这里的实时计算可以优化，不必每秒都算，input时算也可以
      // this.calculateStats(); 
    }, 1000);
  },

  stopTimer() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.data.timer = null;
    }
  },

  /**
   * 核心输入处理 (修复空格和回退bug)
   */
  handleInput(e) {
    if (!this.data.isRunning && !this.data.isFinished) {
      this.startTest();
    }
    if (this.data.isFinished) return;

    const val = e.detail.value;
    const target = this.data.targetText;

    // 防止输入长度超过目标文本
    if (val.length > target.length) {
        // 如果想禁止超打，可以在这里 return
        // 或者只截取有效部分
    }

    // === 全量比对逻辑 ===
    // 这种方式能完美处理删除、粘贴、多字符输入
    const statuses = [];
    let correctCount = 0;

    for (let i = 0; i < target.length; i++) {
      if (i < val.length) {
        // 用户已经输入了该位
        if (val[i] === target[i]) {
          statuses[i] = 'correct';
          correctCount++;
        } else {
          statuses[i] = 'error';
        }
      } else {
        // 用户尚未输入
        statuses[i] = 'pending';
      }
    }

    this.setData({
      typedText: val,
      charStatuses: statuses
    });

    this.calculateStats(val.length, correctCount);

    // 检查完成
    if (val.length === target.length) {
      this.finishTest();
    }
  },

  calculateStats(totalTyped, correctTyped) {
    const timeElapsed = TEST_DURATION - this.data.timeLeft || 1;
    const minutes = timeElapsed / 60;

    // WPM = (总正确字符 / 5) / 分钟数
    const wpm = Math.round((correctTyped / 5) / minutes);
    
    // 准确率
    const acc = totalTyped === 0 ? 100 : Math.round((correctTyped / totalTyped) * 100);

    this.setData({
      WPM: wpm,
      accuracy: acc
    });
  },

  finishTest() {
    this.stopTimer();
    this.setData({
      isRunning: false,
      isFinished: true,
      inputFocus: false,
      finalWPM: this.data.WPM
    });
  },

  focusInput() {
    if (this.data.isFinished) return;
    this.setData({ inputFocus: true });
  }
});