// pages/verbalMemory/verbalMemory.js
const app = getApp();

// 核心词库 - 包含大量常用名词，确保测试的随机性和挑战性
const WORD_LIST = [
    '地球', '天空', '时间', '空间', '自由', '勇气', '梦想', '现实', '生命', '死亡',
    '河流', '海洋', '山脉', '森林', '城市', '乡村', '火车', '汽车', '飞机', '轮船',
    '音乐', '文学', '艺术', '科学', '哲学', '历史', '教育', '经济', '政治', '法律',
    '朋友', '家人', '爱人', '陌生人', '电脑', '手机', '网络', '代码', '数据', '算法',
    '面包', '咖啡', '茶水', '水果', '蔬菜', '阳光', '雨滴', '闪电', '风暴', '云朵',
    '希望', '失落', '快乐', '悲伤', '愤怒', '平静', '成功', '失败', '开始', '结束',
    '建筑', '设计', '颜色', '形状', '机器', '工具', '镜子', '影子', '秘密', '公开',
    '桌子', '椅子', '窗户', '灯光', '空气', '火焰', '声音', '气味', '味道', '触觉',
    '旅行', '探险', '发现', '创造', '等待', '行动', '规则', '例外', '真理', '谎言'
];

Page({
    data: {
        // gameState: 'ready', 'playing', 'finished'
        gameState: 'ready',
        score: 0,
        bestRecord: 0, // 最佳记录 (单词数)

        currentWord: '', // 当前显示的词汇
        isCurrentWordNew: false, // 内部标记：当前词汇是否是新的 (用于判断正确性)
        seenWords: [], // 已经出现过的词汇集合 (记忆库)
        wordPool: [...WORD_LIST], // 剩余可用的新词汇
    },

    onLoad() {
        this.loadBestRecord();
    },

    // 导航回主页
    backToHome() {
        wx.navigateBack({ delta: 1 }).catch(() => {
            wx.redirectTo({ url: '/pages/index/index' });
        });
    },

    // 加载最佳记录
    loadBestRecord() {
        const data = app.getTestData();
        const best = data.verbalMemoryBestScore || 0;
        this.setData({ bestRecord: best });
    },

    // 重置并开始游戏
    startGame() {
        this.setData({
            gameState: 'playing',
            score: 0,
            seenWords: [],
            wordPool: [...WORD_LIST], // 重新加载词库
            currentWord: '',
            isCurrentWordNew: false,
        });
        this.generateNextWord();
    },

    // 从词库中随机选择一个未见的新词
    generateNewWord() {
        if (this.data.wordPool.length === 0) {
            // 词库用尽，理论上不会发生，除非分数极高
            return '词库已尽';
        }
        const pool = this.data.wordPool;
        const randomIndex = Math.floor(Math.random() * pool.length);
        const newWord = pool.splice(randomIndex, 1)[0]; // 移除并获取新词
        return newWord;
    },

    // 决定下一个词汇是“新”还是“旧”，并设置到页面
    generateNextWord() {
        let nextWord;
        let isNew;

        // 策略：随着分数提高，新词汇的比例略微下降，增加旧词的出现频率 (更难)
        // 初始新词概率 65%，旧词 35%
        const newWordProbability = Math.max(0.5, 0.65 - (this.data.score * 0.005)); 
        
        // 1. 判断是新词还是旧词
        if (this.data.seenWords.length === 0 || Math.random() < newWordProbability) {
            // 必须是新词 (如果 memory bank 为空) 或 随机决定是新词
            isNew = true;
            nextWord = this.generateNewWord();
        } else {
            // 是旧词 (从已见词汇中随机选取)
            isNew = false;
            const seen = this.data.seenWords;
            const randomIndex = Math.floor(Math.random() * seen.length);
            nextWord = seen[randomIndex];
        }

        this.setData({
            currentWord: nextWord,
            isCurrentWordNew: isNew,
        });
    },

    // 处理用户点击 "SEEEN" 或 "NEW"
    handleAnswer(e) {
        if (this.data.gameState !== 'playing') return;

        const userAction = e.currentTarget.dataset.action; // 'seen' or 'new'
        const isCorrect = (userAction === 'new' && this.data.isCurrentWordNew) || 
                          (userAction === 'seen' && !this.data.isCurrentWordNew);
        
        // 振动反馈
        if (isCorrect) {
            wx.vibrateShort({ type: 'light' }).catch(() => {});
        } else {
            // 失败时，使用较强的振动
            wx.vibrateLong().catch(() => {}); 
        }

        if (isCorrect) {
            // 答对
            let { seenWords, score, currentWord, isCurrentWordNew } = this.data;
            score++;

            // 如果是新词，加入已见词汇库
            if (isCurrentWordNew) {
                seenWords.push(currentWord);
            }

            this.setData({ score, seenWords });
            this.generateNextWord();
        } else {
            // 答错
            this.endGame();
        }
    },

    // 游戏结束
    endGame() {
        if (this.data.gameState === 'finished') return;

        const finalScore = this.data.score;

        // 保存成绩
        if (app.saveTestData) {
            // Verbal Memory 成绩是越大越好，所以用 max
            app.saveTestData('verbalMemoryBestScore', finalScore, 'max'); 
            this.loadBestRecord();
        }

        this.setData({
            gameState: 'finished',
            // 只需要 finalScore，其他数据可保留用于结算展示
        });
    },
});