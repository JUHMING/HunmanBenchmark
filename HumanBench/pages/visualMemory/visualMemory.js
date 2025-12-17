// pages/visualMemory/index.js
const app = getApp();

// 游戏配置
const MEMORIZE_DURATION = 1500; // 记忆时间 (ms)
const BASE_GRID_SIZE = 3;       // 基础网格大小 (Level 1 是 3x3)
const MAX_ERROR_COUNT = 1;      // 最大错误次数

let memorizeTimer = null; // 记忆倒计时定时器

Page({
    data: {
        // gameState: 'ready', 'memorize', 'input', 'finished'
        phase: 'ready', 
        
        // 游戏数据
        level: 1,           // 当前挑战等级
        gridSize: BASE_GRID_SIZE, // 当前网格边长
        blocksToRemember: 3, // 当前需要记忆的方块数量
        
        grid: [],           // 渲染的格子数据
        cellWidth: '0rpx',  // 动态计算的单元格宽度
        
        correctCount: 0,    // 当前等级已正确点击数
        attempts: 0,        // 总尝试点击次数
        
        memorizeCountdown: (MEMORIZE_DURATION / 1000).toFixed(1), // 记忆倒计时显示
        
        bestRecord: 0,      // 最佳通过等级 (level)
    },

    // 内部数据，不涉及渲染
    _memoryIndices: [],    // 正确方块的索引 (数字)
    _userClickedIndices: [], // 用户已点击的索引 (数字)

    onLoad() {
        this.loadBestRecord();
        // 动态计算单元格宽度，使 board 保持正方形并适应屏幕
        this.calculateCellWidth(); 
    },

    onUnload() {
        if (memorizeTimer) clearInterval(memorizeTimer);
    },

    loadBestRecord() {
        const data = app.getTestData ? app.getTestData() : {};
        const records = data.visualMemoryRecords || [];
        
        if (records.length > 0) {
            // Visual Memory: 越大越好 (取最大值 level)
            const best = Math.max(...records.map(r => r.score));
            this.setData({ bestRecord: best });
        }
    },
    
    // 计算单元格宽度 (适应不同网格大小)
    calculateCellWidth() {
      // ⚠ 原来的代码: const systemInfo = wx.getSystemInfoSync();
      
      // ✅ 修正后的代码: 使用 wx.getWindowInfo() 获取设备信息
      const windowInfo = wx.getWindowInfo();
      const ratio = 750 / windowInfo.windowWidth; // 使用 windowWidth 来计算比例
      
      // ... 后续逻辑保持不变 ...
      
      // 假设 board 最终占据 650rpx 左右的宽度
      const availableWidth = 650;
      const cellSpace = availableWidth - 8 * (this.data.gridSize - 1);
      const cellRpx = Math.floor(cellSpace / this.data.gridSize);
      
      this.setData({
          cellWidth: `${cellRpx}rpx`
      });
  },

    // 初始化/重置游戏数据，并开始当前等级的挑战
    startLevel() {
        if (this.data.phase === 'finished') {
            // 如果是重新开始，重置到 Level 1
            this.setData({
                level: 1,
                gridSize: BASE_GRID_SIZE,
                blocksToRemember: BASE_GRID_SIZE,
            });
        }
        
        this.resetLevelData();
        this.generateGrid();
        
        this.setData({
            phase: 'memorize'
        });
        
        this.startMemorizeTimer();
    },

    // 重置本轮挑战的数据
    resetLevelData() {
        if (memorizeTimer) clearInterval(memorizeTimer);
        this._memoryIndices = [];
        this._userClickedIndices = [];
        this.setData({
            correctCount: 0,
            attempts: 0,
            memorizeCountdown: (MEMORIZE_DURATION / 1000).toFixed(1),
        });
    },

    // 根据当前 level 生成网格
    generateGrid() {
        const { level } = this.data;
        // 难度递增逻辑 (可调整)：
        // Level 1: 3x3, 3 blocks
        // Level 2: 4x4, 4 blocks
        // Level 3: 4x4, 5 blocks
        // Level 4: 5x5, 6 blocks
        
        let gridSize = BASE_GRID_SIZE;
        let blocksToRemember = BASE_GRID_SIZE;
        
        if (level === 1) {
            gridSize = 3;
            blocksToRemember = 3;
        } else if (level === 2) {
            gridSize = 4;
            blocksToRemember = 4;
        } else if (level === 3) {
            gridSize = 4;
            blocksToRemember = 5;
        } else if (level >= 4) {
            // 之后每两级，网格增加 1，方块增加 1
            const baseLevel = 4;
            const diff = level - baseLevel;
            gridSize = 5 + Math.floor(diff / 2); // 4->5, 6->6, 8->7
            blocksToRemember = 6 + diff;
            // 限制最大网格和方块数，防止屏幕溢出或太难
            gridSize = Math.min(gridSize, 8);
            blocksToRemember = Math.min(blocksToRemember, gridSize * gridSize - 2);
        }

        const totalCells = gridSize * gridSize;
        const grid = Array.from({ length: totalCells }, () => ({ isMemory: false, isClicked: false, isCorrect: false }));
        
        // 随机选择要记忆的方块索引
        const indices = Array.from({ length: totalCells }, (_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        this._memoryIndices = indices.slice(0, blocksToRemember);
        
        this._memoryIndices.forEach(index => {
            grid[index].isMemory = true;
        });
        
        this.setData({
            gridSize,
            blocksToRemember,
            grid,
        });

        this.calculateCellWidth(); // 重新计算宽度以适应新网格
    },

    // 记忆阶段计时器
    startMemorizeTimer() {
        let remaining = MEMORIZE_DURATION;
        const startTime = Date.now();

        // 立即进入倒计时状态
        this.setData({
            memorizeCountdown: (remaining / 1000).toFixed(1)
        });

        memorizeTimer = setInterval(() => {
            const elapsed = Date.now() - startTime;
            remaining = MEMORIZE_DURATION - elapsed;

            if (remaining <= 0) {
                clearInterval(memorizeTimer);
                this.enterInputPhase();
                return;
            }

            this.setData({
                memorizeCountdown: (remaining / 1000).toFixed(1)
            });
        }, 100);
    },

    // 进入用户输入阶段
    enterInputPhase() {
        // 清除所有方块的显示状态
        const newGrid = this.data.grid.map(cell => ({ 
            ...cell, 
            isMemory: false, // 隐藏方块
            isClicked: false, 
            isCorrect: false 
        }));
        
        this.setData({
            grid: newGrid,
            phase: 'input'
        });
        
        wx.showToast({
            title: '请点击方块所在位置',
            icon: 'none',
            duration: 1500
        });
    },

    // 处理单元格点击事件 (用户输入阶段)
    handleCellClick(e) {
        if (this.data.phase !== 'input') return;

        const index = parseInt(e.currentTarget.dataset.index);
        const cell = this.data.grid[index];

        // 如果用户已经点击过这个格子，忽略
        if (this._userClickedIndices.includes(index)) return;

        // 记录用户点击
        this._userClickedIndices.push(index);

        const isCorrect = this._memoryIndices.includes(index);
        const key = `grid[${index}]`;

        if (isCorrect) {
            // 1. 正确点击
            this.setData({
                [key]: { ...cell, isClicked: true, isCorrect: true, isMemory: true }, // 显示正确标记并点亮方块
                correctCount: this.data.correctCount + 1,
                attempts: this.data.attempts + 1
            });

            // 检查是否完成本关
            if (this.data.correctCount + 1 === this.data.blocksToRemember) {
                setTimeout(() => {
                    this.levelUp();
                }, 800);
            }
        } else {
            // 2. 错误点击
            // 标记错误
            this.setData({
                [key]: { ...cell, isClicked: true, isCorrect: false, isMemory: true },
                attempts: this.data.attempts + 1
            });
            wx.vibrateShort({ type: 'heavy' }).catch(() => {});

            // 立即结束游戏 (最大错误次数为 1)
            setTimeout(() => {
                this.endGame();
            }, 800); 
        }
    },

    // 挑战成功，进入下一等级
    levelUp() {
        wx.showToast({
            title: `成功! 进入 ${this.data.level + 1} 级`,
            icon: 'success',
            duration: 800
        });
        
        // 增加难度
        this.setData({
            level: this.data.level + 1,
            // grid/blocksToRemember 会在下一次 startLevel 中重新计算
        });

        // 延迟开始下一关
        setTimeout(() => {
            this.startLevel();
        }, 1000);
    },

    // 游戏结束
    endGame() {
        if (this.data.phase === 'finished') return;
        if (memorizeTimer) clearInterval(memorizeTimer);

        // 失败时，实际通过的等级是当前等级 - 1
        const finalScore = this.data.level - 1;
        
        this.setData({
            phase: 'finished',
            // 确保 grid 状态显示为最终结果，以便用户回顾
            grid: this.data.grid.map((cell, index) => {
                if (this._memoryIndices.includes(index)) {
                    return { ...cell, isMemory: true, isClicked: false, isCorrect: true };
                }
                return cell;
            }),
        });

        // 保存成绩
        if (app.saveTestData) {
            app.saveTestData('visualMemory', finalScore);
            this.loadBestRecord();
        }
    }
});