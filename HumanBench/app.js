App({
  globalData: {
      tests: [
          { id: 'reactionTime', name: 'Reaction Time', unit: 'ms', desc: '测试你的视觉反应速度。', image: '/image/icons/reaction_time.png' },
          { id: 'sequenceMemory', name: 'Sequence Memory', unit: 'level', desc: '记住不断增长的按钮按压顺序。', image: '/image/icons/sequence_memory.png' },
          { id: 'aimTrainer', name: 'Aim Trainer', unit: 'ms', desc: '多快能命中所有目标？', image: '/image/icons/aim_trainer.png' },
          { id: 'numberMemory', name: 'Number Memory', unit: 'digit', desc: '记住你能记住的最长数字。', image: '/image/icons/number_memory.png' },
          { id: 'verbalMemory', name: 'Verbal Memory', unit: 'word', desc: '在短期记忆中记住尽可能多的单词。', image: '/image/icons/verbal_memory.png' },
          { id: 'chimpTest', name: 'Chimp Test', unit: 'level', desc: '你比黑猩猩更聪明吗？', image: '/image/icons/sequence_memory.png' },
          { id: 'visualMemory', name: 'Visual Memory', unit: 'level', desc: '记住不断变大的方块板。', image: '/image/icons/sequence_memory.png' },
          { id: 'typing', name: 'Typing', unit: 'WPM', desc: '你每分钟能打多少字？', image: '/image/icons/typing.png' }
      ],
      storageKey: 'cognitiveTestData', // 定义一个全局的本地存储 Key
      userInfo: null
  },

  /**
   * onLaunch 是小程序初始化完成时执行的生命周期函数 (只触发一次)
   */
  onLaunch: function () {
      this.initGlobalStorage(); // 小程序启动时，执行本地存储的初始化检查
  },

  /**
   * 检查和初始化本地存储结构
   */
  initGlobalStorage: function() {
      const storageKey = this.globalData.storageKey;
      try {
          const data = wx.getStorageSync(storageKey);
          
          if (!data) {
              const defaultData = {};
              
              // 为每个测试初始化一个记录字段
              this.globalData.tests.forEach(test => {
                  // Reaction Time, Aim Trainer, Sequence Memory, Chimp Test, Visual Memory 
                  // 这些都需要记录多次成绩来绘制图表
                  if (test.id === 'reactionTime' || test.id === 'aimTrainer' || test.id === 'sequenceMemory' || test.id === 'chimpTest' || test.id === 'visualMemory') {
                      defaultData[test.id + 'Records'] = [];
                  } else {
                      // Number Memory, Verbal Memory, Typing 等只需要记录最高分
                      defaultData[test.id + 'HighScore'] = 0;
                  }
              });

              wx.setStorageSync(storageKey, defaultData);
              console.log('App Launch: 初始化本地存储结构成功。');
          } else {
              console.log('App Launch: 本地存储已存在，跳过初始化。');
          }
      } catch (e) {
          console.error('App Launch: 初始化本地存储失败', e);
      }
  },

  // --- 全局工具方法 (方便页面调用) ---

  /**
   * 全局获取本地存储数据
   */
  getTestData: function() {
      try {
          return wx.getStorageSync(this.globalData.storageKey) || {};
      } catch (e) {
          console.error('获取本地数据失败', e);
          return {};
      }
  },

  /**
   * 全局保存数据到本地存储 (通用浅合并)
   * @param {Object} newData - 要更新的数据对象
   */
  setTestData: function(newData) {
      try {
          const currentData = this.getTestData();
          // 合并旧数据和新数据 (注意，这里是浅合并)
          const updatedData = { ...currentData, ...newData }; 
          wx.setStorageSync(this.globalData.storageKey, updatedData);
          console.log('数据保存成功:', updatedData);
      } catch (e) {
          console.error('保存本地数据失败', e);
      }
  },

  /**
   * 全局保存单次测试成绩到本地存储 (新增的函数，用于 Reaction Time / Sequence Memory等)
   * 适用于需要记录多次成绩取最佳的测试。
   * @param {string} testId - 测试ID (如 'sequenceMemory')
   * @param {number} score - 本次成绩分数
   */
  saveTestData: function(testId, score) {

      const currentData = this.getTestData();
      const key = testId + 'Records';

      let records = currentData[key] || [];
      
      // 记录格式: { score: number, timestamp: number }
      records.push({ 
          score: score, 
          timestamp: Date.now() 
      });

      // 只保留最近的 N 条记录，防止无限增长
      const MAX_RECORDS = 20; 
      if (records.length > MAX_RECORDS) {
          // 保留最新的 N 条记录
          records = records.slice(records.length - MAX_RECORDS);
      }

      const newData = {};
      newData[key] = records;
      this.setTestData(newData);
  }
})