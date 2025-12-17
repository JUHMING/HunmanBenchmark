// pages/aimTrainer/index.js
const app = getApp();

// 游戏配置
const GAME_DURATION = 30;     // 游戏总时长 (秒)
const TARGET_SIZE_RPX = 80;   // 目标尺寸
const TARGET_RESPAWN_DELAY = 600; // 目标生成间隔 
const TARGET_TTL = 1500;      // 目标存活时间

let timerInterval = null;     // 游戏倒计时定时器
let targetInterval = null;    // 目标生成定时器
let targetIdCounter = 0;

Page({
    data: {
        GAME_DURATION: GAME_DURATION,
        // gameState: 'ready', 'playing', 'finished' (移除了 'countdown')
        gameState: 'ready', 
        
        // 游戏数据
        score: 0,
        misses: 0,
        avgTime: 0,         // 平均击中耗时 (ms)
        bestRecord: 0,      // 最佳平均耗时 (ms，越低越好)
        
        // 时间显示
        timeRemaining: GAME_DURATION,  // 数值，用于内部计算
        displayTime: GAME_DURATION.toFixed(1), // 字符串，用于 WXML 显示
        // startCountdown 已移除
        
        targets: [],
        overlayTitle: '瞄准训练',
    },

    // 内部数据，不涉及渲染
    _startTime: 0,          // 游戏开始时间戳
    _hitTimes: [],          // 存储每次击中的耗时数组 [300, 450, ...]
    _lastHitTime: 0,        // 防误触时间戳

    onLoad() {
        this.loadBestRecord();
    },

    onUnload() {
        this.clearAllTimers();
    },

    clearAllTimers() {
        if (timerInterval) clearInterval(timerInterval);
        // countdownInterval 已移除
        if (targetInterval) clearInterval(targetInterval);
        this.data.targets.forEach(t => clearTimeout(t.timeoutId));
    },

    // 加载最佳记录 (平均时间 - 越小越好)
    loadBestRecord() {
        const data = app.getTestData ? app.getTestData() : { aimTrainerBestTime: [] };
        const records = data.aimTrainerBestTime || [];
        
        if (records.length > 0) {
            // 找出最小的时间 (非0)
            const validRecords = records.filter(r => r > 0);
            if (validRecords.length > 0) {
                const best = Math.min(...validRecords);
                this.setData({ bestRecord: best });
            }
        }
    },

    // 步骤 1 & 2 合并: 直接开始游戏
    startGame() {
        this.resetGameData();
        
        // 关键：延迟 100ms 开启游戏状态，防止点击按钮触发 handleMiss
        setTimeout(() => {
            this.setData({
                gameState: 'playing',
                displayTime: GAME_DURATION.toFixed(1)
            });

            this._startTime = Date.now();

            // 启动游戏倒计时 (30s)
            this.startGameTimer();

            // 立即生成第一个目标
            this.generateTarget();
            
            // 启动目标生成循环
            targetInterval = setInterval(() => {
                this.generateTarget();
            }, TARGET_RESPAWN_DELAY);

        }, 100);
    },

    // 游戏主计时器逻辑
    startGameTimer() {
        timerInterval = setInterval(() => {
            const now = Date.now();
            const elapsedSeconds = (now - this._startTime) / 1000;
            let remaining = GAME_DURATION - elapsedSeconds;

            if (remaining <= 0) {
                remaining = 0;
                this.endGame();
            }

            this.setData({
                timeRemaining: remaining, // 内部数值
                displayTime: remaining.toFixed(1) // WXML显示字符串
            });
        }, 100);
    },

    // 生成目标 (带时间戳)
    generateTarget() {
        if (this.data.gameState !== 'playing') return;

        wx.createSelectorQuery().select('#game-area').boundingClientRect(rect => {
            if (!rect) return;

            const systemInfo = wx.getSystemInfoSync();
            const ratio = 750 / systemInfo.windowWidth; 
            const areaWidthRpx = rect.width * ratio;
            const areaHeightRpx = rect.height * ratio;

            const maxX = areaWidthRpx - TARGET_SIZE_RPX;
            const maxY = areaHeightRpx - TARGET_SIZE_RPX;

            const randomX = Math.random() * Math.max(0, maxX);
            const randomY = Math.random() * Math.max(0, maxY);

            const newTarget = {
                id: targetIdCounter++,
                x: `${randomX}rpx`,
                y: `${randomY}rpx`,
                visible: true,
                createTime: Date.now(), // 关键：记录生成时间
                timeoutId: setTimeout(() => {
                    this.removeTarget(newTarget.id);
                }, TARGET_TTL)
            };

            this.setData({
                targets: [...this.data.targets, newTarget]
            });
        }).exec();
    },

    removeTarget(id) {
        const index = this.data.targets.findIndex(t => t.id === id);
        if (index !== -1) {
            clearTimeout(this.data.targets[index].timeoutId);
            const newTargets = this.data.targets.filter(t => t.id !== id);
            this.setData({ targets: newTargets });
        }
    },

    // 处理击中
    handleHit(e) {
        if (this.data.gameState !== 'playing') return;

        this._lastHitTime = e.timeStamp;
        const targetId = parseInt(e.currentTarget.dataset.id);
        
        // 找到目标以计算时间
        const target = this.data.targets.find(t => t.id === targetId);
        if (target) {
            const reactionTime = Date.now() - target.createTime;
            this._hitTimes.push(reactionTime);
            
            // 计算新的平均时间
            const totalTime = this._hitTimes.reduce((a, b) => a + b, 0);
            const newAvg = Math.round(totalTime / this._hitTimes.length);

            this.setData({
                score: this.data.score + 1,
                avgTime: newAvg
            });
        }

        this.removeTarget(targetId);
    },

    // 处理失误
    handleMiss(e) {
        if (this.data.gameState !== 'playing') return;
        if (e.timeStamp === this._lastHitTime) return; // 防冒泡

        this.setData({
            misses: this.data.misses + 1
        });
        wx.vibrateShort({ type: 'light' }).catch(() => {});
    },

    endGame() {
        if (this.data.gameState === 'finished') return;
        this.clearAllTimers();

        const finalAvgTime = this.data.score > 0 ? this.data.avgTime : 0;

        this.setData({
            gameState: 'finished',
            targets: [],
            timeRemaining: 0,
            displayTime: '0.0', // 确保显示归零
        });

        // 保存成绩：平均时间
        if (this.data.score > 0 && app.saveTestData) {
            app.saveTestData('aimTrainerBestTime', finalAvgTime);
            this.loadBestRecord();
        }
    },

    resetGameData() {
        this.clearAllTimers();
        this._hitTimes = [];
        this._lastHitTime = 0;
        targetIdCounter = 0;

        this.setData({
            score: 0,
            misses: 0,
            avgTime: 0,
            timeRemaining: GAME_DURATION,
            displayTime: GAME_DURATION.toFixed(1), // 重置显示时间
            targets: []
        });
    }
});