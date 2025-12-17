// pages/dashboard/dashboard.js
const app = getApp();

Page({
    data: {
        tests: [],
    },

    onShow: function() {
        // 页面显示时加载测试数据
        this.loadTestData();
    },

    loadTestData: function() {
      const allTests = app.globalData.tests;
      const localData = app.getTestData();
  
      const testsWithScores = allTests.map(test => {
          let scoreInfo = {
              score: 'N/A',
              unit: test.unit,
          };
          
          // 修正：isRecordArray 应该包含所有在 app.js 中被初始化为 *Records 的测试ID
          // 这些测试 (reactionTime, aimTrainer, sequenceMemory, chimpTest, visualMemory) 需要从 records 数组中计算最佳成绩
          const isRecordArray = (test.id === 'reactionTime' 
                                 || test.id === 'aimTrainer'
                                 || test.id === 'sequenceMemory' // <--- 补充这个ID
                                 || test.id === 'chimpTest'      // <--- 补充这个ID
                                 || test.id === 'visualMemory');  // <--- 补充这个ID
          
          if (isRecordArray) {
              const records = localData[test.id + 'Records'] || [];
              if (records.length > 0) {
                  // Reaction Time/Aim Trainer: 越小越好 (取最小值) - 单位是 ms
                  // Sequence Memory/Chimp Test/Visual Memory: 越大越好 (取最大值) - 单位是 level
                  
                  let bestScore;
                  if (test.unit === 'ms') {
                      // Reaction Time, Aim Trainer: 取最小值 (越小越好)
                      bestScore = Math.min(...records.map(r => r.score));
                      scoreInfo.label = 'Best';
                  } else {
                      // Sequence Memory, Chimp Test, Visual Memory: 取最大值 (越大越好)
                      bestScore = Math.max(...records.map(r => r.score));
                      scoreInfo.label = 'Max';
                  }
                  scoreInfo.score = bestScore;
              }
          } else {
              // Number Memory, Verbal Memory, Typing: 从 HighScore 单值中取 (越大越好)
              const highscore = localData[test.id + 'HighScore'] || 0;
              if (highscore > 0) {
                  scoreInfo.score = highscore;
                  scoreInfo.label = 'Max';
              }
          }
          return { ...test, scoreInfo };
      });
  
      this.setData({
          tests: testsWithScores
      });
  },

    /**
     * 点击“查看详情”按钮后的跳转逻辑
     * @param {Object} e - 事件对象
     */
    viewStats: function(e) {
        const testId = e.currentTarget.dataset.id;
        
        // 关键逻辑：根据 testId 决定跳转到哪个统计页面
        let url = '';

        if (testId === 'reactionTime') {
            // 反应时间测试的统计页
            url = `/pages/reactionTimeStats/reactionTimeStats?id=${testId}`;
        } else if (testId === 'sequenceMemory') {
            // 序列记忆测试的统计页（新增的逻辑）
            url = `/pages/sequenceMemoryStats/sequenceMemoryStats?id=${testId}`;
        } else {
            // 对于其他未配置统计页的测试
            wx.showToast({
                title: `暂无 ${testId} 统计页`,
                icon: 'none'
            });
            return;
        }

        // 执行跳转
        wx.navigateTo({ url });
    }
});