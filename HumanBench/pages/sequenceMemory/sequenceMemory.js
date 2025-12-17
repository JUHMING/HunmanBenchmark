// 游戏配置
const NUM_BUTTONS = 9; 
const FLASH_DURATION = 500; // 电脑亮起单个按钮的持续时间 (毫秒)
const PAUSE_DURATION = 200; // 电脑亮起两个按钮之间的间隔 (毫秒)
// 移除 HIGHEST_LEVEL_KEY，改为从全局记录中计算最高分
const app = getApp(); // 引入全局 app 实例

Page({
    data: {
        currentState: 'start', // 'start' 或 'game'
        highestLevel: 0,        // 现在这个值将通过计算记录获得
        
        buttons: Array.from({ length: NUM_BUTTONS }, (_, i) => ({ 
            id: i, 
            isLit: false 
        })),
        level: 0,              
        sequence: [],          
        playerSequence: [], 
        isPlaying: false,      // 电脑正在播放序列
        isPlayerTurn: false,   // 轮到玩家操作
        isGameOver: false,
        statusText: '准备好了吗？',
        wrongButtonId: null,   // 玩家按错的按钮ID，用于显示红色
        isSuccessFlash: false, // 用于控制通关时的绿色闪烁
    },

    onLoad() {
        this.loadHighestLevel();
    },

    /**
     * 从全局记录中计算并加载最高等级
     */
    loadHighestLevel() {
        try {
            const localData = app.getTestData();
            const records = localData['sequenceMemoryRecords'] || [];
            
            let maxLevel = 0;
            if (records.length > 0) {
                maxLevel = Math.max(...records.map(r => r.score));
            }

            this.setData({ highestLevel: maxLevel });
        } catch (e) {
            console.error("加载最高等级失败", e);
            this.setData({ highestLevel: 0 });
        }
    },
    
    /**
     * 游戏结束后，保存当前成绩到全局 Records 数组
     * @param {number} finalLevel - 玩家实际达到的最高等级
     */
    saveCurrentGameScore(finalLevel) {
        // 调用 app.js 中的 saveTestData 方法，将成绩作为一条记录保存
        app.saveTestData('sequenceMemory', finalLevel);
        
        // 异步更新界面显示的最高分
        if (finalLevel > this.data.highestLevel) {
             this.setData({ highestLevel: finalLevel });
        }
    },
    
    // --- 界面切换逻辑 ---
    
    enterGame() {
        this.setData({
            currentState: 'game'
        }, () => {
            this.startGame();
        });
    },

    enterStartScreen() {
        this.setData({
            currentState: 'start'
        });
        this.loadHighestLevel();
    },

    // --- 游戏核心逻辑 ---

    resetGame() {
        this.setData({
            level: 0,
            sequence: [],
            isGameOver: false,
            isPlaying: false,
            isPlayerTurn: false,
            statusText: '准备好了吗？',
            wrongButtonId: null,
            isSuccessFlash: false,
            buttons: this.data.buttons.map(btn => ({ ...btn, isLit: false })),
        });
    },

    startGame() {
        this.resetGame();
        this.nextLevel();
    },

    nextLevel() {
        const newLevel = this.data.level + 1;
        this.setData({
            level: newLevel,
            playerSequence: [],
            isPlaying: true, 
            isPlayerTurn: false,
            statusText: `关卡 ${newLevel}: 观察亮起的方块...`,
        });

        this.extendSequence();
    },

    extendSequence() {
        const sequence = this.data.sequence;
        const newButtonId = Math.floor(Math.random() * NUM_BUTTONS); 
        sequence.push(newButtonId);
        
        this.setData({ sequence }, () => {
            this.playSequence(0);
        });
    },

    playSequence(index) {
        const sequence = this.data.sequence;
        
        if (index >= sequence.length) {
            // 序列播放结束，轮到玩家
            setTimeout(() => {
                this.setData({
                    isPlayerTurn: true,
                    isPlaying: false,
                    statusText: '现在轮到你重复序列了！',
                });
            }, PAUSE_DURATION); 
            return;
        }

        const buttonIdToLight = sequence[index];
        this.lightButton(buttonIdToLight);

        setTimeout(() => {
            this.darkButton(buttonIdToLight);
            
            setTimeout(() => {
                this.playSequence(index + 1);
            }, PAUSE_DURATION);
            
        }, FLASH_DURATION);
    },

    // 绿色亮起 -> 下一关 间隔总共 1000ms
    flashSuccess() {
        this.setData({
            isSuccessFlash: true,
            statusText: `🎉 挑战成功！准备进入关卡 ${this.data.level + 1}...`
        });

        const FLASH_DURATION_SUCCESS = 500; 
        const EXTRA_PAUSE_DURATION = 1000; 

        // 步骤 1: 绿色闪烁时间 (500ms 闪烁 + 100ms 缓冲 = 600ms)
        setTimeout(() => {
            // 清除绿色闪烁状态 (绿色熄灭)
            this.setData({
                isSuccessFlash: false,
            });
            
            // 步骤 2:
            setTimeout(() => {
                this.nextLevel();
            }, EXTRA_PAUSE_DURATION);
            
        }, FLASH_DURATION_SUCCESS + 100); 
    },

    lightButton(id) {
        this.setData({ [`buttons[${id}].isLit`]: true });
    },
    darkButton(id) {
        this.setData({ [`buttons[${id}].isLit`]: false });
    },

    handleButtonClick(e) {
        if (!this.data.isPlayerTurn || this.data.isPlaying || this.data.isGameOver) {
            return;
        }

        const clickedId = parseInt(e.currentTarget.dataset.id);
        const playerSequence = this.data.playerSequence;
        const sequence = this.data.sequence;
        
        // 玩家按键后的延迟时间 (300ms)
        const CLICK_FLASH_DURATION = 300; 
        
        // 1. 玩家点击时的按钮闪烁反馈
        this.lightButton(clickedId);
        
        // 2. 调度按钮在 300ms 后熄灭
        setTimeout(() => {
            // 只有在没有触发游戏结束(即 wrongButtonId 为 null)时才熄灭按钮
            if (this.data.wrongButtonId === null) {
                 this.darkButton(clickedId);
            }
        }, CLICK_FLASH_DURATION); 
        
        const currentStep = playerSequence.length;
        
        if (clickedId === sequence[currentStep]) {
            // 玩家按对了
            playerSequence.push(clickedId);
            this.setData({ playerSequence });

            if (playerSequence.length === sequence.length) {
                // 成功完成本轮序列
                this.setData({
                    isPlayerTurn: false,
                    statusText: `✅ 关卡 ${this.data.level} 成功！`,
                });
                
                // *** 修正的逻辑：延迟调用 flashSuccess() ***
                // 等待最后一个按钮的 300ms 闪烁结束后，再开始绿色通关动画
                setTimeout(() => {
                    this.flashSuccess();
                }, CLICK_FLASH_DURATION + 300); // 确保在按钮熄灭后启动下一关逻辑

            }
            
        } else {
            // 玩家按错了
            this.gameOver(clickedId);
        }
    },

    gameOver(wrongId) {
        // 最终等级是玩家成功完成的上一关的等级
        const finalLevel = this.data.level - 1; 

        // !!! 关键改动：将本次成绩保存到全局 Records 数组中 !!!
        this.saveCurrentGameScore(finalLevel);

        this.setData({
            isPlaying: false,
            isPlayerTurn: false,
            isGameOver: true,
            statusText: `❌ 游戏结束! 你成功达到了 ${finalLevel} 关。`,
            wrongButtonId: wrongId, 
        });
    }
});