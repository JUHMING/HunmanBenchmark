// pages/sequenceMemoryStats/sequenceMemoryStats.js
const app = getApp();

Page({
    data: {
        testId: 'sequenceMemory', // 对应的测试 ID
        testName: 'Sequence Memory',
        unit: 'Lvl',
        records: [], // 存储原始记录数组
        stats: {
            bestScore: 0,
            averageScore: 0,
            totalAttempts: 0,
        },
        // 样式数据，保持与主色调一致 (Sequence Memory 通常也是蓝色系或紫色系)
        headerBg: 'linear-gradient(to bottom, #1a50a3 0%, #3a82e8 100%)',

        // ECharts 状态
        ec: {
            lazyLoad: true
        },
        chartOption: null,
        isChartReady: false,
    },

    onLoad: function (options) {
        // 如果从路由传参覆盖ID，则使用参数ID，否则默认为 sequenceMemory
        const { id } = options;
        if (id) {
            this.setData({ testId: id });
        }
        this.loadRecords();
    },

    /**
     * 加载并处理 Sequence Memory 记录数据
     */
    loadRecords: function() {
        const testId = this.data.testId;
        const localData = app.getTestData();
        // 查找的键现在与 app.js 中 saveTestData 的键一致：sequenceMemoryRecords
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
            // 差异点：Sequence Memory 是等级越高越好，所以用 Math.max
            bestScore = Math.max(...scores);
            const sum = scores.reduce((acc, score) => acc + score, 0);
            // 保留一位小数，或者取整，这里取整
            averageScore = Math.round(sum / totalAttempts);
        }

        this.setData({
            records: recordsForDisplay,
            stats: { bestScore, averageScore, totalAttempts },
        }, () => {
             // 只有记录 >= 2 条才尝试绘制图表
            if (totalAttempts >= 2) {
                this.prepareChartOption(sortedByTimeRecords);
                
                wx.nextTick(() => {
                    this.initECharts(); 
                });
            } else {
                this.setData({
                    chartOption: null,
                    isChartReady: false
                });
            }
        });
    },

    /**
     * 准备 ECharts 配置数据
     */
    prepareChartOption: function(sortedRecords) {
        const scores = sortedRecords.map(r => r.score);
        
        // X 轴数据（尝试次数编号）
        const xData = scores.map((_, index) => index + 1);
        
        // Y 轴数据 (等级)
        const yData = scores.map((score, index) => ({ 
            value: score, 
            // 格式化时间为：月/日 时:分
            date: new Date(sortedRecords[index].timestamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        }));

        // 计算Y轴范围，让图表更好看
        const maxScore = Math.max(...scores);
        // Sequence Memory 最低通常是 0，设置一个合理的上限
        const yMax = maxScore + 2; 

        const chartOption = {
            backgroundColor: 'rgba(0, 0, 0, 0)',
            grid: {
                left: 25, right: 15, bottom: 30, top: 30, containLabel: true 
            },
            tooltip: {
                trigger: 'axis',
                formatter: function (params) {
                    let data = params[0].data;
                    return `${data.date}\n等级：${data.value}`;
                }
            },
            xAxis: {
                type: 'category',
                data: xData, 
                name: '次数',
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
                name: '等级 (Lvl)',
                nameTextStyle: { color: 'rgba(255, 255, 255, 0.8)' },
                min: 0, 
                max: yMax,
                minInterval: 1, // 保证刻度是整数
                splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.3)', type: 'dashed' } },
                axisLine: { show: false },
                axisLabel: { color: 'rgba(255, 255, 255, 0.7)' }
            },
            series: [{
                type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
                lineStyle: { width: 3, color: '#fdd835' }, 
                itemStyle: { color: '#fdd835' },
                areaStyle: {
                    opacity: 0.8,
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [{
                            offset: 0, color: 'rgba(253, 216, 53, 0.5)' 
                        }, {
                            offset: 1, color: 'rgba(253, 216, 53, 0.0)' 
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
                            formatter: '平均: {c}', 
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

    initECharts: function() {
        if (!this.data.isChartReady || !this.data.chartOption) return;

        const ecComponent = this.selectComponent('#my-chart'); 
        
        if (ecComponent) {
            ecComponent.init((canvas, width, height, dpr) => {
                const echarts = require('../../ec-canvas/echarts'); 
                const chart = echarts.init(canvas, null, {
                    width: width, height: height, devicePixelRatio: dpr 
                });
                chart.setOption(this.data.chartOption);
                return chart;
            });
        }
    },
});