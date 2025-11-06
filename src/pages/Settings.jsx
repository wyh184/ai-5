import { useState } from 'react'
import { User, Bell, Shield, Palette, Save, Database, Download, Upload, Trash2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import storageService from '../services/storageService'

export default function Settings() {
  const [settings, setSettings] = useState({
    profile: {
      name: '张三',
      email: 'zhangsan@example.com',
      institution: '某某大学',
      field: '计算机科学'
    },
    notifications: {
      email: true,
      browser: true,
      aiSuggestions: true,
      weeklyReport: false
    },
    privacy: {
      shareData: false,
      saveHistory: true,
      publicProfile: false
    },
    appearance: {
      theme: 'light',
      language: 'zh-CN',
      fontSize: 'medium'
    }
  })

  const [activeTab, setActiveTab] = useState('profile')

  const tabs = [
    { id: 'profile', name: '个人资料', icon: User },
    { id: 'notifications', name: '通知设置', icon: Bell },
    { id: 'privacy', name: '隐私安全', icon: Shield },
    { id: 'appearance', name: '外观设置', icon: Palette },
    { id: 'data', name: '数据管理', icon: Database }
  ]

  const handleSave = () => {
    localStorage.setItem('userSettings', JSON.stringify(settings))
    // 同时保存到storageService中
    storageService.setUserPreferences(settings.appearance)
    toast.success('设置已保存！')
  }

  // 数据管理功能
  const exportAllData = () => {
    try {
      const exportData = storageService.exportData()
      const jsonString = JSON.stringify(exportData, null, 2)
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai_paper_data_${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('所有数据导出成功')
    } catch (error) {
      console.error('导出数据失败:', error)
      toast.error('导出数据失败，请稍后重试')
    }
  }

  const importAllData = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.json')) {
      toast.error('请上传JSON格式的文件')
      event.target.value = ''
      return
    }

    if (!window.confirm('导入数据将替换当前所有数据，确定继续吗？')) {
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target.result)
        const success = storageService.importData(importData)
        if (success) {
          toast.success('数据导入成功，请刷新页面以应用更改')
        } else {
          toast.error('导入数据格式无效')
        }
      } catch (error) {
        console.error('导入数据失败:', error)
        toast.error('导入失败，请检查文件格式是否正确')
      }
    }
    reader.onerror = () => {
      toast.error('文件读取失败')
    }
    reader.readAsText(file)
    event.target.value = ''
  }

  const clearAllData = () => {
    if (!window.confirm('确定要清除所有数据吗？此操作不可撤销！这将删除所有收藏、设置和历史记录。')) {
      return
    }

    try {
      const success = storageService.clearAllData()
      if (success) {
        toast.success('所有数据已清除，请刷新页面')
      } else {
        toast.error('清除数据失败，请稍后重试')
      }
    } catch (error) {
      console.error('清除数据失败:', error)
      toast.error('清除数据失败，请稍后重试')
    }
  }

  // 获取存储统计信息
  const getStorageStats = () => {
    try {
      return storageService.getStorageStats()
    } catch (error) {
      console.error('获取存储统计失败:', error)
      return {
        searchHistoryCount: 0,
        savedPapersCount: 0,
        totalSize: 0,
        lastUpdated: null
      }
    }
  }

  const storageStats = getStorageStats()

  const handleProfileChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        [field]: value
      }
    }))
  }

  const handleNotificationChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [field]: value
      }
    }))
  }

  const handlePrivacyChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [field]: value
      }
    }))
  }

  const handleAppearanceChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        [field]: value
      }
    }))
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">设置</h1>
        <p className="text-gray-600">管理您的个人资料和偏好设置</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* 侧边导航 */}
        <div className="lg:col-span-1">
          <nav className="card p-4">
            <ul className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <li key={tab.id}>
                    <button
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors duration-200 ${
                        activeTab === tab.id
                          ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-700'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{tab.name}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>

        {/* 设置内容 */}
        <div className="lg:col-span-3">
          <div className="card">
            {activeTab === 'profile' && (
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">个人资料</h2>
                <div className="space-y-6">
                  <div className="p-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      姓名
                    </label>
                    <input
                      type="text"
                      value={settings.profile.name}
                      onChange={(e) => handleProfileChange('name', e.target.value)}
                      className="input-field"
                    />
                  </div>
                  
                  <div className="p-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      邮箱
                    </label>
                    <input
                      type="email"
                      value={settings.profile.email}
                      onChange={(e) => handleProfileChange('email', e.target.value)}
                      className="input-field"
                    />
                  </div>
                  
                  <div className="p-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      所属机构
                    </label>
                    <input
                      type="text"
                      value={settings.profile.institution}
                      onChange={(e) => handleProfileChange('institution', e.target.value)}
                      className="input-field"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      研究领域
                    </label>
                    <select
                      value={settings.profile.field}
                      onChange={(e) => handleProfileChange('field', e.target.value)}
                      className="input-field"
                    >
                      <option value="计算机科学">计算机科学</option>
                      <option value="医学">医学</option>
                      <option value="经济学">经济学</option>
                      <option value="教育学">教育学</option>
                      <option value="工程技术">工程技术</option>
                      <option value="社会科学">社会科学</option>
                      <option value="其他">其他</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">数据管理</h2>
                
                {/* 存储统计信息 */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
                  <h3 className="text-lg font-medium text-blue-800 mb-4">存储统计</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <p className="text-sm text-gray-500">收藏文献</p>
                      <p className="text-2xl font-bold text-blue-600">{storageStats.savedPapersCount}</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <p className="text-sm text-gray-500">搜索历史</p>
                      <p className="text-2xl font-bold text-blue-600">{storageStats.searchHistoryCount}</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <p className="text-sm text-gray-500">存储大小</p>
                      <p className="text-2xl font-bold text-blue-600">{Math.round(storageStats.totalSize / 1024 * 100) / 100} KB</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 shadow-sm">
                      <p className="text-sm text-gray-500">最后更新</p>
                      <p className="text-xl font-medium text-blue-600">
                        {storageStats.lastUpdated ? 
                          new Date(storageStats.lastUpdated).toLocaleString('zh-CN') : 
                          '暂无数据'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* 数据导出导入 */}
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">导出数据</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      导出所有数据，包括收藏文献、搜索历史和用户设置。导出的文件可用于备份或导入到其他设备。
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <button
                        onClick={exportAllData}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Download className="h-5 w-5" />
                        导出所有数据
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">导入数据</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      导入之前导出的数据文件。导入将替换当前所有数据，请确保在导入前备份重要数据。
                    </p>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                      <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <label className="block">
                        <span className="sr-only">选择文件</span>
                        <input
                          type="file"
                          accept=".json"
                          onChange={importAllData}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-600 file:text-white hover:file:bg-primary-700 cursor-pointer"
                        />
                      </label>
                      <p className="mt-2 text-xs text-gray-500">
                        支持 .json 格式文件，最大 10MB
                      </p>
                    </div>
                  </div>

                  {/* 清除数据 */}
                  <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                    <div className="flex items-start gap-4">
                      <AlertTriangle className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
                      <div>
                        <h3 className="text-lg font-medium text-red-900 mb-2">清除所有数据</h3>
                        <p className="text-sm text-red-700 mb-4">
                          此操作将永久删除所有数据，包括收藏文献、搜索历史和用户设置。数据删除后无法恢复！
                        </p>
                        <button
                          onClick={clearAllData}
                          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                          <Trash2 className="h-5 w-5" />
                          清除所有数据
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">通知设置</h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">邮件通知</h3>
                      <p className="text-sm text-gray-600">接收重要更新和AI建议的邮件通知</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.email}
                        onChange={(e) => handleNotificationChange('email', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">浏览器通知</h3>
                      <p className="text-sm text-gray-600">在浏览器中接收实时通知</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.browser}
                        onChange={(e) => handleNotificationChange('browser', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">AI建议通知</h3>
                      <p className="text-sm text-gray-600">当AI有新的写作建议时通知您</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.aiSuggestions}
                        onChange={(e) => handleNotificationChange('aiSuggestions', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">周报</h3>
                      <p className="text-sm text-gray-600">每周接收写作进度报告</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.weeklyReport}
                        onChange={(e) => handleNotificationChange('weeklyReport', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">隐私安全</h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">数据分享</h3>
                      <p className="text-sm text-gray-600">匿名分享使用数据以帮助改进产品</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.shareData}
                        onChange={(e) => handlePrivacyChange('shareData', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">保存历史记录</h3>
                      <p className="text-sm text-gray-600">保存您的写作历史以便后续查看</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.saveHistory}
                        onChange={(e) => handlePrivacyChange('saveHistory', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">公开个人资料</h3>
                      <p className="text-sm text-gray-600">允许其他用户查看您的基本资料</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy.publicProfile}
                        onChange={(e) => handlePrivacyChange('publicProfile', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">外观设置</h2>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      主题
                    </label>
                    <select
                      value={settings.appearance.theme}
                      onChange={(e) => handleAppearanceChange('theme', e.target.value)}
                      className="input-field"
                    >
                      <option value="light">浅色主题</option>
                      <option value="dark">深色主题</option>
                      <option value="auto">跟随系统</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      语言
                    </label>
                    <select
                      value={settings.appearance.language}
                      onChange={(e) => handleAppearanceChange('language', e.target.value)}
                      className="input-field"
                    >
                      <option value="zh-CN">简体中文</option>
                      <option value="zh-TW">繁體中文</option>
                      <option value="en-US">English</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      字体大小
                    </label>
                    <select
                      value={settings.appearance.fontSize}
                      onChange={(e) => handleAppearanceChange('fontSize', e.target.value)}
                      className="input-field"
                    >
                      <option value="small">小</option>
                      <option value="medium">中</option>
                      <option value="large">大</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab !== 'data' && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <button
                  onClick={handleSave}
                  className="btn-primary flex items-center space-x-2"
                >
                  <Save className="h-4 w-4" />
                  <span>保存设置</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}