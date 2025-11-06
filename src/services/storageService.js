// 本地存储服务 - 数据持久化管理
class StorageService {
  constructor() {
    this.storageKey = 'ai_paper_assistant_data'
    this.defaultData = {
      searchHistory: [],
      savedPapers: [],
      aiConfig: {},
      userPreferences: {
        theme: 'light',
        language: 'zh-CN',
        defaultSearchType: 'all',
        defaultAIProvider: 'LOCAL'
      }
    }
    this.data = this.loadData()
  }

  // 加载数据
  loadData() {
    try {
      const stored = localStorage.getItem(this.storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        // 合并默认数据，确保新字段存在
        return {
          ...this.defaultData,
          ...parsed,
          userPreferences: {
            ...this.defaultData.userPreferences,
            ...(parsed.userPreferences || {})
          }
        }
      }
    } catch (error) {
      console.error('加载本地存储数据失败:', error)
    }
    return { ...this.defaultData }
  }

  // 保存数据
  saveData() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data))
      return true
    } catch (error) {
      console.error('保存本地存储数据失败:', error)
      return false
    }
  }

  // 搜索历史管理
  addSearchHistory(query, filters = {}, resultsCount = 0) {
    const searchRecord = {
      id: Date.now().toString(),
      query,
      filters,
      resultsCount,
      timestamp: new Date().toISOString(),
      date: new Date().toLocaleDateString('zh-CN')
    }

    // 添加到历史记录开头
    this.data.searchHistory.unshift(searchRecord)

    // 限制历史记录数量（最多50条）
    if (this.data.searchHistory.length > 50) {
      this.data.searchHistory = this.data.searchHistory.slice(0, 50)
    }

    this.saveData()
    return searchRecord
  }

  getSearchHistory(limit = 10) {
    return this.data.searchHistory.slice(0, limit)
  }

  clearSearchHistory() {
    this.data.searchHistory = []
    return this.saveData()
  }

  // 收藏文献管理
  savePaper(paper) {
    const existingIndex = this.data.savedPapers.findIndex(p => p.id === paper.id)
    
    if (existingIndex >= 0) {
      // 更新现有文献
      this.data.savedPapers[existingIndex] = {
        ...this.data.savedPapers[existingIndex],
        ...paper,
        updatedAt: new Date().toISOString()
      }
    } else {
      // 添加新文献
      this.data.savedPapers.unshift({
        ...paper,
        savedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }

    this.saveData()
    return true
  }

  getSavedPapers() {
    return this.data.savedPapers
  }

  removeSavedPaper(paperId) {
    this.data.savedPapers = this.data.savedPapers.filter(p => p.id !== paperId)
    return this.saveData()
  }

  isPaperSaved(paperId) {
    return this.data.savedPapers.some(p => p.id === paperId)
  }

  // AI配置管理
  setAIConfig(config) {
    this.data.aiConfig = { ...this.data.aiConfig, ...config }
    return this.saveData()
  }

  getAIConfig() {
    return this.data.aiConfig
  }

  // 用户偏好设置
  setUserPreferences(preferences) {
    this.data.userPreferences = { ...this.data.userPreferences, ...preferences }
    return this.saveData()
  }

  getUserPreferences() {
    return this.data.userPreferences
  }

  // 导出数据
  exportData() {
    return {
      ...this.data,
      exportTimestamp: new Date().toISOString(),
      version: '1.0'
    }
  }

  // 导入数据
  importData(data) {
    try {
      if (data && typeof data === 'object') {
        this.data = {
          ...this.defaultData,
          ...data,
          userPreferences: {
            ...this.defaultData.userPreferences,
            ...(data.userPreferences || {})
          }
        }
        return this.saveData()
      }
      return false
    } catch (error) {
      console.error('导入数据失败:', error)
      return false
    }
  }

  // 清除所有数据
  clearAllData() {
    this.data = { ...this.defaultData }
    return this.saveData()
  }

  // 获取存储统计信息
  getStorageStats() {
    return {
      searchHistoryCount: this.data.searchHistory.length,
      savedPapersCount: this.data.savedPapers.length,
      totalSize: JSON.stringify(this.data).length,
      lastUpdated: this.data.searchHistory[0]?.timestamp || null
    }
  }
}

// 创建全局存储服务实例
const storageService = new StorageService()

export default storageService