// pages/index/index.js
const app = getApp(); // 获取全局 App 实例

Page({
  data: {
    tests: [], // 存储所有测试列表
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function () {
    this.initTestsData(); // 在页面加载时，加载并展示数据
  },

  /**
   * 生命周期函数--监听页面显示
   * 每次从测试页返回主页时，更新成绩
   */
  onShow: function() {
    this.initTestsData();
  },

  /**
   * 初始化测试数据（不再加载本地成绩）
   */
  initTestsData: function() {
    const allTests = app.globalData.tests; // 从 app.js 获取测试配置
    
    // 简化数据结构，直接将原始测试列表绑定到页面。
    // 为了防止WXML因为缺少 scoreInfo 而崩溃，这里为每个测试添加一个默认的空 scoreInfo
    const simpleTests = allTests.map(test => {
        return { 
            ...test, 
            scoreInfo: { score: 'N/A', unit: test.unit, label: '' }
        };
    });

    this.setData({
      tests: simpleTests
    });
    
    console.log('Tests data loaded directly from globalData:', simpleTests);
  },
  
  // 导航逻辑保持不变
  goToDashboard: function() {
    // 实际应跳转到仪表盘页面
    wx.showToast({ title: '功能待实现：跳转到仪表盘', icon: 'none' });
  },

  goToTest: function(e) {
    const testId = e.currentTarget.dataset.id;
    // 实际应跳转到相应的测试页面
    wx.showToast({ title: `进入 ${testId} 测试`, icon: 'none' });
    wx.navigateTo({ url: `/pages/${testId}/${testId}` });
  }
})