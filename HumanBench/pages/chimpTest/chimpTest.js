// pages/chimpTest/chimpTest.js
const app = getApp();

// 游戏配置
const INITIAL_N = 4;        // 初始数字数量
const MEMORIZE_DURATION = 1500; // 记忆时间 (毫秒)
const TARGET_SIZE_RPX = 80; // 目标尺寸 (需与 WXSS 保持一致)
const FAIL_ANIMATION_DURATION = 500; // 失败动画持续时间

let memorizeTimer = null; // 记忆定时器
let countdownInterval = null; // 倒计时显示定时器
let failTimeout = null; // 失败处理定时器

Page({
    data: {
        TARGET_SIZE_RPX: TARGET_SIZE_RPX,
        // gameState: 'ready', 'memorizing', 'recall', 'finished'
        gameState: 'ready', 
        
        // 游戏数据
        currentN: INITIAL_N, // 当前关卡数字数量 (N)
        nextNumberToClick: 1, // 下一个期望点击的数字
        bestRecord: 0,      // 历史最高 N 值
        
        // 界面显示
        displayStateText: '准备',
        memorizeCountdown: (MEMORIZE_DURATION / 1000).toFixed(1), // 记忆倒计时显示
        
        targets: [], // 目标数组 [{number: 1, x: '...', y: '...', isHidden: true, status: ''}]
    },

    onLoad() {
        this.loadBestRecord();
    },

    onUnload() {
        this.clearAllTimers();
    },

    clearAllTimers() {
        if (memorizeTimer) clearTimeout(memorizeTimer);
        if (countdownInterval) clearInterval(countdownInterval);
        if (failTimeout) clearTimeout(failTimeout);
        memorizeTimer = null;
        countdownInterval = null;
        failTimeout = null;
    },

    // 加载最佳记录 (最高通过的 N 值)
    loadBestRecord() {
        // 假设 app.getTestData 和 app.saveTestData 存在于全局 app 对象中，用于持久化存储
        const data = app.getTestData ? app.getTestData() : { chimpTestBestN: 0 };
        const bestN = data.chimpTestBestN || 0;
        this.setData({ bestRecord: bestN });
    },

    // 步骤 1: 开始游戏 / 进入第一轮
    startGame() {
        this.resetGameData();
        // 延迟开始，防止点击按钮触发 handleAreaTap
        setTimeout(() => {
            this.startMemorizing();
        }, 100);
    },

    // 步骤 2: 生成数字并开始记忆
    startMemorizing() {
        this.clearAllTimers();
        // 确保在尺寸查询前设置状态，使 #game-area 处于可见状态
        this.setData({
            gameState: 'memorizing',
            displayStateText: `记忆阶段 (N=${this.data.currentN})`,
            nextNumberToClick: 1, // 重置为 1
            memorizeCountdown: (MEMORIZE_DURATION / 1000).toFixed(1),
        });
        
        // 异步生成目标，因为需要获取容器尺寸
        this.generateTargets(this.data.currentN).then(() => {
            // 目标生成成功后，启动记忆倒计时
            if (this.data.targets.length < this.data.currentN) {
                // 如果生成的数量不足，可能是尺寸获取问题，直接结束游戏或给出提示
                console.error("Warning: Failed to place all targets. Ending game.");
                this.endGame();
                return;
            }

            let startTime = Date.now();
            
            // 倒计时显示
            countdownInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                let remaining = MEMORIZE_DURATION - elapsed;
                
                if (remaining <= 0) {
                    remaining = 0;
                    this.startRecall();
                    return; // 确保在 startRecall 中清理计时器
                }
                
                this.setData({
                    memorizeCountdown: (remaining / 1000).toFixed(1)
                });
            }, 100);
    
            // 记忆结束后进入回忆阶段
            memorizeTimer = setTimeout(() => {
                this.startRecall();
            }, MEMORIZE_DURATION);
        }).catch(err => {
            console.error("Error generating targets:", err);
            // 处理尺寸获取失败的情况
            this.endGame();
        });
    },

    // 步骤 3: 隐藏数字并进入回忆阶段
    startRecall() {
        this.clearAllTimers(); // 清除记忆定时器和倒计时
        
        // 隐藏所有数字
        const targets = this.data.targets.map(t => ({...t, isHidden: true}));

        this.setData({
            gameState: 'recall',
            displayStateText: `回忆阶段 (点击 1)`,
            targets: targets,
        });
    },

    // 步骤 4: 处理用户点击目标
    handleNumberClick(e) {
        if (this.data.gameState !== 'recall') return;
        
        const clickedNumber = parseInt(e.currentTarget.dataset.number);
        const expectedNumber = this.data.nextNumberToClick;
        
        const targets = this.data.targets;
        const targetIndex = targets.findIndex(t => t.number === clickedNumber);

        if (targetIndex === -1) return; // 不应该发生

        if (clickedNumber === expectedNumber) {
            // ✅ 正确点击
            
            // 1. 完成目标：显示数字并变绿
            targets[targetIndex].isHidden = false; 
            targets[targetIndex].status = 'correct'; 
            
            // 2. 更新下一个期望数字
            const newNextNumber = expectedNumber + 1;
            
            this.setData({
                targets: targets,
                nextNumberToClick: newNextNumber
            });

            // 3. 检查是否完成本轮
            if (newNextNumber > this.data.currentN) {
                // 完成本轮，进入下一轮
                this.nextLevel();
            } else {
                 // 更新状态栏提示
                this.setData({
                    displayStateText: `回忆阶段 (点击 ${newNextNumber})`,
                });
            }

        } else {
            // ❌ 错误点击
            
            // 触发失败动画和震动
            targets[targetIndex].status = 'failed';
            this.setData({ targets: targets });
            wx.vibrateLong().catch(() => {});
            
            // 延迟后结束游戏
            failTimeout = setTimeout(() => {
                this.endGame();
            }, FAIL_ANIMATION_DURATION);
        }
    },

    // 处理用户点击游戏区域非目标区域
    handleAreaTap() {
        if (this.data.gameState === 'recall' && this.data.targets.length > 0) {
             wx.showToast({
                title: '请点击数字点',
                icon: 'none',
                duration: 800
            });
        }
    },

    // 步骤 5: 成功完成一轮，进入下一轮
    nextLevel() {
        // 更新最高纪录（当前 N 成功通过）
        if (this.data.currentN > this.data.bestRecord && app.saveTestData) {
             app.saveTestData('chimpTestBestN', this.data.currentN);
             this.loadBestRecord(); 
        }
        
        const newN = this.data.currentN + 1;
        
        this.setData({
            currentN: newN,
            targets: [] // 清空当前目标，准备下一轮
        });

        // 立即进入下一轮记忆阶段
        setTimeout(() => {
            this.startMemorizing();
        }, 500); // 稍作延迟，给用户一个缓冲时间
    },

    // 步骤 6: 游戏结束 (点击错误)
    endGame() {
        this.clearAllTimers();
        
        const finalBestN = this.data.currentN - 1; // 成功的最高数字是 N-1

        // 更新并保存最佳记录
        if (finalBestN > this.data.bestRecord && app.saveTestData) {
            app.saveTestData('chimpTestBestN', finalBestN);
            this.loadBestRecord();
        }

        this.setData({
            gameState: 'finished',
            targets: [], // 清空目标
            displayStateText: '测试结束',
            currentN: INITIAL_N, // 重置 N 为初始值
        });
    },

    // 重置所有游戏状态数据
    resetGameData() {
        this.clearAllTimers();
        
        this.setData({
            gameState: 'ready',
            currentN: INITIAL_N,
            nextNumberToClick: 1,
            displayStateText: '准备',
            targets: []
        });
    },

    /**
     * 工具函数：生成随机位置的目标数字
     * @param {number} count 需要生成的数字数量
     * @returns {Promise<void>}
     */
    generateTargets(count) {
        return new Promise((resolve, reject) => {
            wx.createSelectorQuery().select('#game-area').boundingClientRect(rect => {
                if (!rect || rect.width === 0 || rect.height === 0) {
                    console.error('Game Area Bounding Rect is invalid or zero.');
                    reject('Invalid area dimensions');
                    return;
                }
    
                // *** 修复点：使用 wx.getWindowInfo() 替代 wx.getSystemInfoSync() ***
                // 优先使用 wx.getWindowInfo() 获取窗口信息，如果不存在则使用旧 API 作为 fallback
                const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
                // 屏幕宽度（单位：px），用于计算 rpx/px 比例
                const screenWidthPx = windowInfo.windowWidth || windowInfo.screenWidth; 
                
                // 计算 px 和 rpx 之间的比例 (小程序标准: 750rpx = 屏幕宽度 px)
                const ratio = 750 / screenWidthPx; 
                
                // 目标尺寸 (px)
                const targetSizePx = TARGET_SIZE_RPX / ratio;

                // 游戏区域可用最大坐标 (px)
                const maxX = rect.width - targetSizePx;
                const maxY = rect.height - targetSizePx;

                const minDistance = targetSizePx * 1.5; // 确保目标之间有一定距离

                let newTargets = [];
                for (let i = 1; i <= count; i++) {
                    let randomXPx, randomYPx, overlap;
                    let attemptCount = 0;
                    const maxAttempts = 100;

                    do {
                        overlap = false;
                        // 在 [0, maxX] 像素范围内生成随机位置
                        randomXPx = Math.random() * Math.max(0, maxX);
                        randomYPx = Math.random() * Math.max(0, maxY);
                        attemptCount++;
    
                        // 检查与现有目标的重叠
                        for (const existingTarget of newTargets) {
                            // 获取现有目标中心点的像素坐标
                            const existingXRpx = parseFloat(existingTarget.x);
                            const existingYRpx = parseFloat(existingTarget.y);
                            const existingXPx = existingXRpx / ratio;
                            const existingYPx = existingYRpx / ratio;
                            
                            // 检查左上角距离（近似圆心距离）
                            const distanceX = Math.abs(randomXPx - existingXPx);
                            const distanceY = Math.abs(randomYPx - existingYPx);
                            
                            const centerDistance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);

                            if (centerDistance < minDistance) {
                                overlap = true;
                                break;
                            }
                        }
                        if (attemptCount >= maxAttempts) break; // 防止死循环
                    } while (overlap);
    
                    if (!overlap) {
                        // 将像素坐标转换回 rpx 格式的字符串用于 WXML style
                        const randomXRpx = randomXPx * ratio;
                        const randomYRpx = randomYPx * ratio;

                        newTargets.push({
                            number: i,
                            x: `${randomXRpx}rpx`,
                            y: `${randomYRpx}rpx`,
                            isHidden: false, // 记忆阶段可见
                            status: '' // 'correct', 'failed'
                        });
                    } else {
                        console.error('Failed to place target after 100 attempts.');
                    }
                }
    
                // 确保生成后立即渲染
                this.setData({ targets: newTargets }, resolve);
    
            }).exec();
        });
    }
});