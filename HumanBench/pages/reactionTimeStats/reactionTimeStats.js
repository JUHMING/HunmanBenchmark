// pages/reactionTimeStats/reactionTimeStats.js
const app = getApp();

Page({
    data: {
        testId: 'reactionTime', // 对应的测试 ID
        testName: 'Reaction Time',
        unit: 'ms',
        records: [], // 存储原始记录数组 (score: number, timestamp: number)
        stats: {
            bestScore: 0,
            averageScore: 0,
            totalAttempts: 0,
        },
        // 样式数据，确保与主页风格一致
        headerBg: 'linear-gradient(to bottom, #1a50a3 0%, #3a82e8 100%)',

        // ECharts 状态 (新增)
        ec: {
            lazyLoad: true // 延迟加载，需要手动调用 initECharts
        },
        chartOption: null,
        isChartReady: false, // 关键：控制 WXML 中 ec-canvas 的显示
    },

    onLoad: function (options) {
        const { id } = options;
        this.setData({ testId: id || 'defaultTest' });
        this.loadRecords();
    },

    /**
     * 加载并处理 Reaction Time 记录数据
     */
    loadRecords: function() {
        const testId = this.data.testId;
        const localData = app.getTestData();
        const recordsKey = testId + 'Records';
        
        const allRecords = localData[recordsKey] || [];
        
        // 1. 用于图表绘制：按时间升序排列 (从旧到新)
        const sortedByTimeRecords = allRecords.sort((a, b) => a.timestamp - b.timestamp);
        // 2. 用于列表展示：按时间降序 (从新到旧)
        const recordsForDisplay = [...sortedByTimeRecords].reverse();

        // --- 计算统计数据 ---
        let bestScore = 0;
        let averageScore = 0;
        let totalAttempts = allRecords.length;

        if (totalAttempts > 0) {
            const scores = allRecords.map(r => r.score);
            bestScore = Math.min(...scores);
            const sum = scores.reduce((acc, score) => acc + score, 0);
            averageScore = Math.round(sum / totalAttempts);
        }

        this.setData({
            records: recordsForDisplay,
            stats: { bestScore, averageScore, totalAttempts },
        }, () => {
             // 只有记录 >= 2 条才尝试绘制图表
            if (totalAttempts >= 2) {
                this.prepareChartOption(sortedByTimeRecords);
                
                // 使用 wx.nextTick 确保 WXML 节点完成渲染，再调用初始化
                wx.nextTick(() => {
                    this.initECharts(); 
                });
            } else {
                // 数据不足时重置图表状态
                this.setData({
                    chartOption: null,
                    isChartReady: false
                });
            }
        });
    },

    /**
     * 准备 ECharts 配置数据
     * @param {Array} sortedRecords - 按时间升序排列的记录
     */
    prepareChartOption: function(sortedRecords) {
        const scores = sortedRecords.map(r => r.score);
        
        // X 轴数据（尝试次数编号）
        const xData = scores.map((_, index) => index + 1);
        
        // Y 轴数据 (分数)
        const yData = scores.map((score, index) => ({ 
            value: score, 
            // 用于 tooltip 显示日期
            date: new Date(sortedRecords[index].timestamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        }));

        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const padding = 50; 
        const yMax = Math.ceil((maxScore + padding) / 50) * 50;
        const yMin = Math.max(0, Math.floor((minScore - padding) / 50) * 50);

        const chartOption = {
            backgroundColor: 'rgba(0, 0, 0, 0)', // 透明背景
            grid: {
                left: 25, right: 10, bottom: 30, top: 30, containLabel: true 
            },
            tooltip: {
                trigger: 'axis',
                formatter: function (params) {
                    let data = params[0].data;
                    return `${data.date}\n成绩：${data.value} ms`;
                }
            },
            xAxis: {
                type: 'category',
                data: xData, 
                name: '尝试次数',
                nameTextStyle: {
                    color: 'rgba(255, 255, 255, 0.8)', padding: [10, 0, 0, 0]
                },
                axisLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.4)' } },
                axisLabel: {
                    color: 'rgba(255, 255, 255, 0.7)',
                    interval: Math.floor(scores.length / 5) > 0 ? Math.floor(scores.length / 5) : 0, 
                },
                axisTick: { show: false }
            },
            yAxis: {
                type: 'value',
                name: '反应时间 (ms)',
                nameTextStyle: { color: 'rgba(255, 255, 255, 0.8)' },
                min: yMin, max: yMax,
                splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.3)', type: 'dashed' } },
                axisLine: { show: false },
                axisLabel: { color: 'rgba(255, 255, 255, 0.7)' }
            },
            series: [{
                type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
                lineStyle: { width: 3, color: '#fdd835' }, // 亮黄色线条
                itemStyle: { color: '#fdd835' },
                areaStyle: {
                    opacity: 0.8,
                    // 修正：使用标准的渐变色对象配置，避免 require 错误
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [{
                            offset: 0, color: 'rgba(253, 216, 53, 0.5)' // 渐变起始颜色
                        }, {
                            offset: 1, color: 'rgba(253, 216, 53, 0.0)' // 渐变结束颜色
                        }]
                    }
                },
                data: yData,
                markLine: {
                    silent: true,
                    data: [{
                        yAxis: this.data.stats.averageScore, name: '平均值',
                        lineStyle: { type: 'dashed', color: '#ef5350' },
                        label: { 
                            formatter: '平均: {c} ms', 
                            color: '#ef5350',
                            position: 'end'
                        }
                    }]
                }
            }]
        };

        this.setData({ 
            chartOption: chartOption,
            isChartReady: true 
        });
    },

    /**
     * 初始化 ECharts 实例
     */
    initECharts: function() {
        if (!this.data.isChartReady || !this.data.chartOption) return;

        // 关键修正：使用 WXML 中正确的 ID #my-chart
        const ecComponent = this.selectComponent('#my-chart'); 
        console.log('EC Component Found:', !!ecComponent);
        
        if (ecComponent) {
            ecComponent.init((canvas, width, height, dpr) => {

                const echarts = require('../../ec-canvas/echarts'); 
                
                const chart = echarts.init(canvas, null, {
                    width: width, height: height, devicePixelRatio: dpr 
                });
                
                // chart.setOption 必须在 init 回调内部调用
                chart.setOption(this.data.chartOption);
                
                return chart;
            });
        }
    },
});
