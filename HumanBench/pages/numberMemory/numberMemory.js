// pages/numberMemory/numberMemory.js
const app = getApp();

// 内部定时器ID
let memorizeTimeout = null;

Page({
    data: {
        // gameState: 'ready', 'memorize', 'input', 'finished'
        gameState: 'ready', 
        
        // 游戏数据
        level: 1,           // 当前关卡难度 (N 位数), 游戏开始从 1 位数开始
        currentNumber: '',  // 当前要记忆的数字 (字符串)
        userInput: '',      // 用户输入的数字
        memorizeTime: 0,    // 记忆剩余时间 (秒)
        bestRecord: 0,      // 最佳记录 (位数，越高越好)
        
        // 内部计时器ID
        _memorizeTimerId: null,
    },

    onLoad() {
        this.loadBestRecord(); // 加载最高成绩
    },

    onUnload() {
        this.clearAllTimers();
    },

    onHide() {
        this.clearAllTimers();
    },

    // --- 游戏流程控制 ---

    /**
     * 开始游戏或进入下一关
     * 游戏开始时，将 level 重置为 1 位数
     */
    startGame() {
        this.clearAllTimers();
        this.setData({
            gameState: 'ready',
            level: 1, // 总是从 1 位数开始
            userInput: '',
            currentNumber: '',
            memorizeTime: 0,
            
        }, () => {
            // 延迟进入，确保UI刷新
            setTimeout(() => {
                this.startLevel(this.data.level);
            }, 300);
        });
    },

    /**
     * 开始新的一关
     * @param {number} numDigits - 当前关卡位数
     */
    startLevel(numDigits) {
        if (numDigits < 1) return;

        const number = this.generateRandomNumber(numDigits);
        
        // 记忆时间：每位 1 秒，至少 2 秒
        const timeToMemorize = Math.max(2, numDigits);

        this.setData({
            gameState: 'memorize',
            currentNumber: number,
            userInput: '', // 清空上一次的输入
            memorizeTime: timeToMemorize,
        });

        // 启动记忆倒计时
        this.startMemorizeTimer(timeToMemorize);
    },

    /**
     * 启动记忆倒计时
     * @param {number} duration - 倒计时时长
     */
    startMemorizeTimer(duration) {
        this.clearAllTimers();
        let timeRemaining = duration;

        const timer = setInterval(() => {
            timeRemaining--;
            this.setData({ memorizeTime: timeRemaining });

            if (timeRemaining <= 0) {
                this.clearAllTimers();
                this.promptInput();
            }
        }, 1000);

        this.setData({ _memorizeTimerId: timer });
    },

    /**
     * 切换到输入状态
     */
    promptInput() {
        this.setData({
            gameState: 'input',
            memorizeTime: 0,
        });
    },

    /**
     * 处理用户输入
     */
    handleInput(e) {
        // 确保只保留数字，并且长度不能超过当前关卡位数
        const numDigits = this.data.level;
        let input = e.detail.value.replace(/\D/g, ''); 
        if (input.length > numDigits) {
            input = input.substring(0, numDigits);
        }
        this.setData({
            userInput: input
        });
    },

    /**
     * 提交答案
     */
    submitAnswer() {
        this.clearAllTimers();
        const userInput = this.data.userInput.trim();
        const currentNumber = this.data.currentNumber;
        const currentLevel = this.data.level;

        if (userInput === currentNumber) {
            // 答案正确，进入下一关
            wx.showToast({
                title: `正确！进入 ${currentLevel + 1} 位`,
                icon: 'success',
                duration: 1000
            });
            this.setData({ level: currentLevel + 1 });
            setTimeout(() => this.startLevel(currentLevel + 1), 1200);

        } else {
            // 答案错误，游戏结束
            this.endGame();
        }
    },

    /**
     * 游戏结束
     */
    endGame() {
        this.clearAllTimers();
        // 成功通过的最高位数是 level - 1
        const finalLevel = this.data.level - 1; 

        this.setData({
            gameState: 'finished',
            // 确保在结束页面显示正确的最终分数
            // 当前显示的 level 仍是失败的关卡，scoreBoard 显示 level-1
        });

        // 保存成绩
        if (finalLevel > 0 && app.saveTestData) {
            // Number Memory 记录的是成功通过的最高位数
            app.saveTestData('numberMemory', finalLevel, true); // true 表示分数越大越好
            this.loadBestRecord();
        }
        wx.vibrateLong().catch(() => {});
    },

    /**
     * 返回主页
     */
    backToHome() {
        this.clearAllTimers();
        wx.navigateBack();
    },

    // --- 辅助函数 ---

    /**
     * 加载最高记录
     */
    loadBestRecord() {
        const data = app.getTestData();
        // 确保使用正确的 key: numberMemoryRecords
        const records = data.numberMemoryRecords || []; 

        if (records.length > 0) {
            // Number Memory 越大越好
            const best = Math.max(...records.map(r => r.score)); 
            this.setData({ bestRecord: best });
        } else {
            this.setData({ bestRecord: 0 });
        }
    },

    /**
     * 生成指定位数的随机数字字符串
     * @param {number} n - 位数
     */
    generateRandomNumber(n) {
        if (n <= 0) return '';
        let num = '';
        // 确保第一位不是 0
        num += Math.floor(Math.random() * 9) + 1; 
        for (let i = 1; i < n; i++) {
            num += Math.floor(Math.random() * 10);
        }
        // 确保生成的数字位数与 n 完全一致
        if (num.length !== n) {
             console.error("Number generation length mismatch!");
             return this.generateRandomNumber(n); // 递归重试
        }
        return num;
    },

    /**
     * 清除所有定时器
     */
    clearAllTimers() {
        if (this.data._memorizeTimerId) {
            clearInterval(this.data._memorizeTimerId);
            this.setData({ _memorizeTimerId: null });
        }
    }
});