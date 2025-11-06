import axios from 'axios'

// 学术API服务配置
const ACADEMIC_APIS = {
  CROSSREF: {
    baseURL: import.meta.env.VITE_CROSSREF_API_URL || 'https://api.crossref.org',
    endpoints: {
      works: '/works'
    }
  },
  ARXIV: {
    baseURL: import.meta.env.VITE_ARXIV_API_URL || 'http://export.arxiv.org/api',
    endpoints: {
      query: '/query'
    }
  }
}

class CNKIService {
  // 登录状态存储键名
  static get AUTH_TOKEN_KEY() {
    return 'cnki_auth_token'
  }
  
  static get USER_INFO_KEY() {
    return 'cnki_user_info'
  }
  
  // 检查用户是否已登录
  static isLoggedIn() {
    return !!localStorage.getItem(this.AUTH_TOKEN_KEY)
  }
  
  // 获取登录用户信息
  static getUserInfo() {
    const info = localStorage.getItem(this.USER_INFO_KEY)
    return info ? JSON.parse(info) : null
  }
  
  // 知网登录
  static async login(username, password) {
    // 添加全局开关，允许通过localStorage临时启用/禁用真实API调用
    const useMockDataOnly = localStorage.getItem('cnki_mock_mode') === 'true';
    
    // 只有在未设置强制使用模拟数据的情况下才尝试真实API
    if (!useMockDataOnly) {
      try {
        console.log('尝试调用真实中央财经大学图书馆认证系统登录');
        // 尝试通过中央财经大学图书馆认证系统登录
        const response = await fetch('http://lib.cufe.edu.cn/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: JSON.stringify({
            username,
            password,
            service: 'cnki'
          })
        })
        
        if (!response.ok) {
          console.warn('登录API返回非成功状态:', response.status);
          throw new Error('登录失败，请检查用户名和密码')
        }
        
        const data = await response.json()
        
        if (data.success && data.token) {
          // 存储认证信息
          localStorage.setItem(this.AUTH_TOKEN_KEY, data.token)
          localStorage.setItem(this.USER_INFO_KEY, JSON.stringify(data.userInfo || {}))
          
          console.log('真实API登录成功');
          return {
            success: true,
            message: '登录成功',
            userInfo: data.userInfo,
            isRealAuth: true
          }
        } else {
          throw new Error(data.message || '登录失败')
        }
      } catch (error) {
        console.error('知网真实API登录失败:', error)
        
        // 只有在开发环境或明确要求模拟数据时才使用模拟登录
        if (import.meta.env.DEV || localStorage.getItem('cnki_allow_fallback') === 'true') {
          console.log('回退到模拟登录');
        } else {
          // 在非开发环境且未允许回退时，直接返回错误
          return {
            success: false,
            message: error.message || '登录失败，请稍后重试'
          }
        }
      }
    }
    
    // 模拟登录逻辑（开发环境或真实API失败时使用）
    const mockUserInfo = {
      username,
      name: `用户${username}`,
      institution: '中央财经大学',
      loginTime: new Date().toISOString(),
      isMockData: true
    }
    localStorage.setItem(this.AUTH_TOKEN_KEY, 'mock_token_' + Date.now())
    localStorage.setItem(this.USER_INFO_KEY, JSON.stringify(mockUserInfo))
    
    return {
      success: true,
      message: '登录成功（模拟数据）',
      userInfo: mockUserInfo,
      isMockAuth: true
    }
  }
  
  // 登出
  static logout() {
    localStorage.removeItem(this.AUTH_TOKEN_KEY)
    localStorage.removeItem(this.USER_INFO_KEY)
  }
  
  // 获取认证头
  static getAuthHeaders() {
    const token = localStorage.getItem(this.AUTH_TOKEN_KEY)
    return token ? { 'Authorization': `Bearer ${token}` } : {}
  }
  
  // 网络环境检测
  static async detectNetworkEnvironment() {
    const environments = {
      CAMPUS_NETWORK: 'campus',      // 校园网
      VPN_CONNECTED: 'vpn',          // VPN连接
      OFF_CAMPUS: 'off_campus',      // 校外无VPN
      UNKNOWN: 'unknown'             // 未知
    };
    
    try {
      // 开发环境下也尝试检测真实网络环境，但提供更明确的日志
      if (import.meta.env.DEV) {
        console.log('开发环境：尝试检测真实网络环境');
      }
      
      // 检测校园网访问
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      try {
        const campusCheck = await fetch('http://lib.cufe.edu.cn/status', {
          mode: 'no-cors',
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        if (campusCheck) {
          return environments.CAMPUS_NETWORK;
        }
      } catch (error) {
        clearTimeout(timeoutId);
        // 忽略取消和错误
      }
      
      // 检测VPN连接
      const vpnController = new AbortController();
      const vpnTimeoutId = setTimeout(() => vpnController.abort(), 5000);
      
      try {
        const vpnCheck = await fetch('https://vpn.cufe.edu.cn/status', {
          signal: vpnController.signal
        });
        clearTimeout(vpnTimeoutId);
        
        if (vpnCheck && vpnCheck.status === 200) {
          return environments.VPN_CONNECTED;
        }
      } catch (error) {
        clearTimeout(vpnTimeoutId);
        // 忽略取消和错误
      }
      
      return environments.OFF_CAMPUS;
      
    } catch (error) {
      console.warn('网络环境检测失败:', error.message);
      return environments.UNKNOWN;
    }
  }
  
  // 获取访问指导信息
  static getAccessGuide(networkEnv) {
    const guides = {
      campus: {
        status: 'success',
        message: '✅ 检测到您在中央财经大学校园网环境',
        instruction: '可以直接访问知网数据库',
        action: null
      },
      vpn: {
        status: 'success', 
        message: '✅ 检测到您已连接中央财经大学VPN',
        instruction: '可以通过VPN访问知网数据库',
        action: null
      },
      off_campus: {
        status: 'warning',
        message: '⚠️ 检测到您在校外网络环境',
        instruction: '请连接中央财经大学VPN以访问知网数据库',
        action: {
          type: 'vpn_guide',
          title: '连接VPN指南',
          url: 'https://lib.cufe.edu.cn/vpn-guide'
        }
      },
      unknown: {
        status: 'error',
        message: '❓ 无法确定网络环境',
        instruction: '请确保在校园网或连接VPN后使用',
        action: {
          type: 'contact_library',
          title: '联系图书馆',
          url: 'https://lib.cufe.edu.cn/contact'
        }
      }
    };
    
    return guides[networkEnv] || guides.unknown;
  }
  // 文献搜索 - 支持多种学术API
  static async searchLiterature(query, filters = {}) {
    // 优先尝试通过中央财经大学图书馆访问
    try {
      const cufeResult = await this.searchWithCUFEAccess(query, filters)
      if (cufeResult && cufeResult.success && cufeResult.data.length > 0) {
        console.log('通过中央财经大学图书馆成功访问知网')
        return cufeResult
      }
    } catch (error) {
      console.warn('图书馆访问失败，尝试其他API:', error.message)
    }
    
    try {
      // 优先使用CrossRef API（期刊论文）
      if (filters.type === 'journal' || filters.type === 'all' || !filters.type) {
        try {
          const crossrefResults = await this.searchCrossRef(query, filters)
          if (crossrefResults.success && crossrefResults.data.length > 0) {
            return crossrefResults
          }
        } catch (error) {
          console.warn('CrossRef搜索失败，尝试其他API:', error)
        }
      }
      
      // 如果期刊搜索无结果或搜索预印本，使用arXiv API
      if (filters.type === 'preprint' || filters.type === 'all' || !filters.type) {
        try {
          const arxivResults = await this.searchArXiv(query, filters)
          if (arxivResults.success && arxivResults.data.length > 0) {
            return arxivResults
          }
        } catch (error) {
          console.warn('arXiv搜索失败，使用模拟数据:', error)
        }
      }
      
      // 所有API都失败时，使用模拟数据作为备用方案
      return await this.searchMockData(query, filters)
      
    } catch (error) {
      console.error('文献搜索出错:', error)
      // 降级到模拟数据
      return await this.searchMockData(query, filters)
    }
  }
  
  static async searchWithCUFEAccess(query, filters = {}) {
    // 总是尝试调用真实的图书馆API，无论是否开发环境
    if (import.meta.env.DEV) {
      console.log('开发环境：尝试调用真实图书馆API搜索');
    }
    
    // 中央财经大学图书馆代理访问知网
    const proxyUrl = `http://lib.cufe.edu.cn/cnki-proxy/search`
    
    try {
      // 使用AbortController防止请求超时
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CUFE-Student': 'true',
          'X-Requested-With': 'XMLHttpRequest',
          ...this.getAuthHeaders()
        },
        body: JSON.stringify({
          keyword: query,
          filters: filters,
          institution: '中央财经大学'
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const result = await response.json()
        
        // 标记数据来源为中央财经大学图书馆
        if (result.data) {
          result.data = result.data.map(paper => ({
            ...paper,
            source: 'CNKI（中央财经大学图书馆）',
            hasFullText: true,
            downloadAvailable: true,
            institution: '中央财经大学'
          }))
        }
        
        return result
      }
    } catch (error) {
      throw new Error(`图书馆访问失败: ${error.message}`)
    }
    
    return null
  }
  
  // CrossRef API搜索
  static async searchCrossRef(query, filters = {}) {
    // 开发环境也尝试调用真实API
    if (import.meta.env.DEV) {
      console.log('开发环境：尝试调用真实CrossRef API搜索');
      // 保留尝试真实API的逻辑
    }
    
    try {
      const params = {
        query: query,
        rows: 20,
        sort: 'relevance',
        filter: 'type:journal-article'
      }
      
      if (filters.year && filters.year !== 'all') {
        params.filter += `,from-pub-date:${filters.year}`
      }
      
      const response = await axios.get(`${ACADEMIC_APIS.CROSSREF.baseURL}${ACADEMIC_APIS.CROSSREF.endpoints.works}`, {
        params: params,
        timeout: 10000
      })
      
      if (response.data && response.data.message && response.data.message.items) {
        const items = response.data.message.items.map(item => ({
          id: `CROSSREF_${item.DOI}`,
          title: item.title ? item.title[0] : '无标题',
          authors: item.author ? item.author.map(author => 
            `${author.given || ''} ${author.family || ''}`.trim()
          ) : [],
          journal: item['container-title'] ? item['container-title'][0] : '未知期刊',
          year: item.created ? new Date(item.created['date-time']).getFullYear() : new Date().getFullYear(),
          volume: item.volume,
          issue: item.issue,
          pages: item.page,
          keywords: item.subject || [],
          abstract: item.abstract || '暂无摘要',
          citations: item['is-referenced-by-count'] || 0,
          doi: item.DOI,
          url: item.URL,
          type: 'journal',
          source: 'CrossRef'
        }))
        
        return {
          success: true,
          data: items,
          message: `从CrossRef找到 ${items.length} 篇相关文献`
        }
      }
      
      return {
        success: false,
        data: [],
        message: '未找到相关文献'
      }
      
    } catch (error) {
      console.error('CrossRef搜索失败:', error)
      throw error
    }
  }
  
  // arXiv API搜索
  static async searchArXiv(query, filters = {}) {
    // 开发环境也尝试调用真实API
    if (import.meta.env.DEV) {
      console.log('开发环境：尝试调用真实arXiv API搜索');
    }
    
    // 创建AbortController实例用于请求超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    try {
      // 构建查询参数
      const params = new URLSearchParams();
      params.append('search_query', `all:${query}`);
      params.append('start', '0');
      params.append('max_results', '10');
      params.append('sortBy', 'relevance');
      params.append('sortOrder', 'descending');
      
      // 添加年份过滤条件
      if (filters.year && filters.year !== 'all') {
        params.append('date-filter', `${filters.year}0101 TO ${filters.year}1231`);
      }
      
      // 构建完整的请求URL
      const url = `${ACADEMIC_APIS.ARXIV.baseURL}?${params.toString()}`;
      
      // 发送API请求
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'text/xml', // arXiv API返回XML格式
          'Content-Type': 'application/json'
        }
      });
      
      // 清除超时定时器
      clearTimeout(timeoutId);
      
      // 检查响应状态
      if (!response.ok) {
        throw new Error(`arXiv API请求失败: ${response.status}`);
      }
      
      // 获取并解析XML响应
      const data = await response.text();
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(data, 'text/xml');
      
      // 检查XML解析错误
      const parserError = xmlDoc.querySelector('parsererror');
      if (parserError) {
        throw new Error('arXiv API返回的XML格式无效');
      }
      
      // 提取条目并转换为所需格式
      const entries = xmlDoc.getElementsByTagName('entry');
      const items = Array.from(entries).map(entry => {
        // 提取基本信息，使用可选链操作符避免空引用
        const idElement = entry.getElementsByTagName('id')[0];
        const titleElement = entry.getElementsByTagName('title')[0];
        const summaryElement = entry.getElementsByTagName('summary')[0];
        const publishedElement = entry.getElementsByTagName('published')[0];
        
        // 提取作者列表
        const authorElements = entry.getElementsByTagName('author');
        const authors = Array.from(authorElements).map(author => {
          const nameElement = author.getElementsByTagName('name')[0];
          return nameElement ? nameElement.textContent : 'Unknown';
        });
        
        // 提取分类信息
        const categoryElement = entry.getElementsByTagName('category')[0];
        const category = categoryElement ? categoryElement.getAttribute('term') : '';
        
        // 提取DOI和PDF链接
        const doiLink = entry.querySelector('link[title="doi"]');
        const pdfLink = entry.querySelector('link[title="pdf"]');
        
        // 构建返回对象
        return {
          id: `ARXIV_${idElement ? idElement.textContent.split('/').pop() : 'unknown'}`,
          title: titleElement ? titleElement.textContent.trim() : '无标题',
          authors: authors,
          abstract: summaryElement ? summaryElement.textContent.trim() : '暂无摘要',
          year: publishedElement ? new Date(publishedElement.textContent).getFullYear() : null,
          journal: category ? `arXiv:${category}` : 'arXiv Preprint',
          type: 'preprint',
          source: 'arXiv',
          url: idElement ? idElement.textContent : '',
          pdfUrl: pdfLink ? pdfLink.getAttribute('href') : null,
          doi: doiLink ? doiLink.getAttribute('href')?.replace('http://dx.doi.org/', '') : null
        };
      });
      
      // 返回成功结果
      return {
        success: true,
        data: items,
        message: `从arXiv找到 ${items.length} 篇相关预印本`
      };
    } catch (error) {
      // 确保清除超时定时器
      clearTimeout(timeoutId);
      
      // 处理不同类型的错误
      if (error.name === 'AbortError') {
        console.error('arXiv搜索请求超时');
        throw new Error('请求超时，请检查网络连接');
      }
      
      console.error('arXiv搜索失败:', error.message);
      throw new Error(`arXiv搜索失败: ${error.message}`);
    }
  }
  
  // 模拟数据搜索（备用方案）
  static async searchMockData(query, filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 800))
    
    // 扩展模拟数据，提供更多搜索结果
    const mockResults = [
      {
        id: 'CNKI_001',
        title: '深度学习在自然语言处理中的应用研究',
        authors: ['张明', '李华'],
        institution: '清华大学计算机系',
        journal: '计算机学报',
        year: 2023,
        volume: 46,
        issue: 3,
        pages: '456-468',
        keywords: ['深度学习', '自然语言处理', '神经网络'],
        abstract: '本文综述了深度学习在自然语言处理领域的应用现状和发展趋势。首先介绍了深度学习的基本原理和主要模型，然后详细分析了其在机器翻译、文本分类、情感分析等任务中的应用。最后讨论了当前面临的挑战和未来发展方向。',
        citations: 128,
        downloads: 542,
        doi: '10.12345/j.cnki.123456',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=JSJX202303005&v=',
        type: 'journal',
        source: '模拟数据'
      },
      {
        id: 'CNKI_002',
        title: '人工智能技术在医疗诊断中的最新进展',
        authors: ['王强', '刘敏', '陈刚'],
        institution: '北京大学医学部',
        journal: '中华医学杂志',
        year: 2023,
        volume: 103,
        issue: 15,
        pages: '1125-1132',
        keywords: ['人工智能', '医疗诊断', '图像识别', '深度学习'],
        abstract: '近年来，人工智能技术在医疗诊断领域取得了显著进展。本文综述了AI在医学影像分析、病理诊断、辅助决策等方面的应用，分析了当前技术的优势和局限性，并展望了未来的发展方向。',
        citations: 89,
        downloads: 421,
        doi: '10.12345/j.cnki.234567',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=ZHYY202315001&v=',
        type: 'journal',
        source: '模拟数据'
      },
      {
        id: 'CNKI_003',
        title: '大数据环境下的知识图谱构建技术研究',
        authors: ['赵磊', '孙伟'],
        institution: '中科院计算所',
        journal: '软件学报',
        year: 2022,
        volume: 33,
        issue: 8,
        pages: '2876-2890',
        keywords: ['知识图谱', '大数据', '实体识别', '关系抽取'],
        abstract: '随着大数据时代的到来，知识图谱作为重要的知识表示和管理工具得到了广泛关注。本文系统分析了大数据环境下知识图谱构建的关键技术，包括数据获取、信息抽取、知识融合等，并介绍了典型应用案例。',
        citations: 203,
        downloads: 678,
        doi: '10.12345/j.cnki.345678',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2022&filename=RJXB202208002&v=',
        type: 'journal',
        source: '模拟数据'
      },
      {
        id: 'CNKI_004',
        title: '基于深度学习的图像识别算法研究',
        authors: ['陈明', '刘伟'],
        institution: '上海交通大学电子工程系',
        journal: '计算机研究与发展',
        year: 2022,
        volume: 59,
        issue: 11,
        pages: '2345-2356',
        keywords: ['深度学习', '卷积神经网络', '图像识别', '计算机视觉'],
        abstract: '本文提出了一种基于深度学习的高效图像识别算法，通过改进卷积神经网络结构，有效提高了识别准确率和处理速度。实验结果表明，该算法在多个标准数据集上均取得了优异的性能表现。',
        citations: 156,
        downloads: 723,
        doi: '10.12345/j.cnki.456789',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2022&filename=JSJZ202211008&v=',
        type: 'journal',
        source: '模拟数据'
      },
      {
        id: 'CNKI_005',
        title: '自然语言处理在智能客服系统中的应用',
        authors: ['张小红', '李大伟'],
        institution: '浙江大学人工智能学院',
        journal: '人工智能学报',
        year: 2023,
        volume: 38,
        issue: 2,
        pages: '345-356',
        keywords: ['自然语言处理', '智能客服', '对话系统', '情感分析'],
        abstract: '本文探讨了自然语言处理技术在智能客服系统中的应用现状和发展趋势。通过分析实际案例，展示了NLP技术如何帮助企业提升客户服务质量和效率，降低运营成本。',
        citations: 98,
        downloads: 456,
        doi: '10.12345/j.cnki.567890',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=RJXB202302007&v=',
        type: 'journal',
        source: '模拟数据'
      },
      {
        id: 'CNKI_006',
        title: '机器学习算法在金融风险评估中的应用',
        authors: ['王小明', '赵雪'],
        institution: '中央财经大学金融学院',
        journal: '金融研究',
        year: 2023,
        volume: 40,
        issue: 5,
        pages: '123-134',
        keywords: ['机器学习', '金融风险', '信用评估', '算法模型'],
        abstract: '本文研究了机器学习算法在金融风险评估中的应用，通过对比不同算法模型在信用风险评估任务中的表现，提出了一种基于集成学习的风险评估框架，能够有效提高风险预测的准确性。',
        citations: 187,
        downloads: 654,
        doi: '10.12345/j.cnki.678901',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=JRKX202305012&v=',
        type: 'journal',
        source: '模拟数据'
      }
    ]
    
    // 对查询词进行预处理，实现更宽松的搜索匹配
    const processQuery = (text) => {
      if (!text) return '';
      return text.toLowerCase().trim();
    };
    
    const lowerQuery = processQuery(query);
    
    // 根据查询词过滤结果 - 实现更宽松的匹配
    let results = mockResults.filter(item => {
      // 如果查询词为空，返回所有结果
      if (!lowerQuery) return true;
      
      // 标题匹配（不区分大小写）
      const titleMatch = item.title.toLowerCase().includes(lowerQuery);
      
      // 作者匹配（不区分大小写）
      const authorMatch = item.authors.some(author => 
        author.toLowerCase().includes(lowerQuery)
      );
      
      // 摘要匹配（不区分大小写）
      const abstractMatch = item.abstract.toLowerCase().includes(lowerQuery);
      
      // 关键词匹配（不区分大小写）
      const keywordMatch = item.keywords.some(keyword => 
        keyword.toLowerCase().includes(lowerQuery)
      );
      
      // 期刊名匹配（不区分大小写）
      const journalMatch = item.journal.toLowerCase().includes(lowerQuery);
      
      // 任意一个字段匹配即可
      return titleMatch || authorMatch || abstractMatch || keywordMatch || journalMatch;
    });
    
    // 如果严格匹配没有结果，尝试部分关键词匹配
    if (results.length === 0 && lowerQuery) {
      const queryWords = lowerQuery.split(/\s+/);
      results = mockResults.filter(item => {
        // 检查是否包含查询词中的任意一个关键词
        return queryWords.some(word => {
          if (word.length < 2) return false; // 忽略太短的词
          
          const titleContains = item.title.toLowerCase().includes(word);
          const abstractContains = item.abstract.toLowerCase().includes(word);
          const keywordContains = item.keywords.some(k => k.toLowerCase().includes(word));
          
          return titleContains || abstractContains || keywordContains;
        });
      });
    }
    
    // 应用年份过滤器
    if (filters.year && filters.year !== 'all') {
      results = results.filter(item => item.year.toString() === filters.year)
    }
    
    // 应用类型过滤器
    if (filters.type && filters.type !== 'all') {
      results = results.filter(item => item.type === filters.type)
    }
    
    return {
      success: true,
      data: results,
      message: '搜索成功（模拟数据）'
    }
  }

  // 获取文献详情 - 支持多种数据源
  static async getLiteratureDetail(id) {
    try {
      // 根据ID前缀判断数据源
      if (id.startsWith('CROSSREF_')) {
        return await this.getCrossRefDetail(id.replace('CROSSREF_', ''))
      } else if (id.startsWith('ARXIV_')) {
        return await this.getArXivDetail(id.replace('ARXIV_', ''))
      } else {
        // 默认使用模拟数据
        return await this.getMockDetail(id)
      }
    } catch (error) {
      console.error('获取文献详情出错:', error)
      // 降级到模拟数据
      return await this.getMockDetail(id)
    }
  }

  // 获取文献全文内容
  static async getFullText(id) {
    try {
      // 根据ID前缀判断数据源并获取全文
      if (id.startsWith('CROSSREF_')) {
        return await this.getCrossRefFullText(id.replace('CROSSREF_', ''))
      } else if (id.startsWith('ARXIV_')) {
        return await this.getArXivFullText(id.replace('ARXIV_', ''))
      } else {
        return await this.getMockFullText(id)
      }
    } catch (error) {
      console.error('获取文献全文出错:', error)
      return {
        success: false,
        data: null,
        message: '获取文献全文失败'
      }
    }
  }

  // CrossRef全文获取
  static async getCrossRefFullText(doi) {
    try {
      // 尝试通过Unpaywall获取开放获取全文
      const unpaywallResponse = await axios.get(`https://api.unpaywall.org/v2/${doi}?email=your-email@example.com`, {
        timeout: 10000
      })
      
      if (unpaywallResponse.data && unpaywallResponse.data.best_oa_location) {
        const fullTextUrl = unpaywallResponse.data.best_oa_location.url
        return {
          success: true,
          data: {
            url: fullTextUrl,
            format: 'pdf',
            source: 'Unpaywall',
            isOpenAccess: true
          },
          message: '获取开放获取全文成功'
        }
      }
      
      // 如果Unpaywall没有结果，尝试其他方式
      return {
        success: false,
        data: null,
        message: '该文献暂无开放获取全文'
      }
      
    } catch (error) {
      console.error('CrossRef全文获取失败:', error)
      throw error
    }
  }

  // arXiv全文获取
  static async getArXivFullText(arxivId) {
    try {
      // arXiv直接提供PDF下载
      const pdfUrl = `https://arxiv.org/pdf/${arxivId}.pdf`
      
      return {
        success: true,
        data: {
          url: pdfUrl,
          format: 'pdf',
          source: 'arXiv',
          isOpenAccess: true
        },
        message: '获取arXiv全文成功'
      }
      
    } catch (error) {
      console.error('arXiv全文获取失败:', error)
      throw error
    }
  }

  // 模拟数据全文获取
  static async getMockFullText(id) {
    // 模拟全文数据
    return {
      success: true,
      data: {
        url: `https://example.com/papers/${id}.pdf`,
        format: 'pdf',
        source: '模拟数据',
        isOpenAccess: true
      },
      message: '获取模拟全文成功'
    }
  }

  // 文献下载功能
  static async downloadLiterature(id, format = 'pdf') {
    try {
      // 首先获取文献详情
      const detailResponse = await this.getLiteratureDetail(id)
      if (!detailResponse.success) {
        throw new Error('无法获取文献信息')
      }

      const literature = detailResponse.data
      
      // 获取认证头
      const authHeaders = this.getAuthHeaders();
      
      // 优先尝试通过中央财经大学图书馆下载（使用认证信息）
      if (literature.source && literature.source.includes('中央财经大学图书馆')) {
        try {
          const libraryDownload = await this.downloadWithCUFEAccess(literature, format);
          if (libraryDownload) {
            console.log('通过中央财经大学图书馆成功下载');
            return {
              success: true,
              data: {
                url: URL.createObjectURL(libraryDownload.content),
                filename: libraryDownload.filename,
                format: format
              },
              message: 'PDF下载链接已生成'
            };
          }
        } catch (error) {
          console.warn('图书馆下载失败，使用备用方案:', error.message);
        }
      }
      
      // 如果有知网官方链接且已登录，尝试直接从知网下载
      if (literature.url && Object.keys(authHeaders).length > 0) {
        try {
          const response = await fetch(literature.url, {
            method: 'GET',
            headers: {
              ...authHeaders,
              'X-CUFE-Auth': 'true',
              'X-Requested-With': 'XMLHttpRequest'
            },
            credentials: 'include'
          })
          
          if (response.ok) {
            const blob = await response.blob()
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = this.getDownloadFilename(literature, format)
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
            
            return {
              success: true,
              data: {
                url: url,
                filename: this.getDownloadFilename(literature, format),
                format: format
              },
              message: '文献下载成功',
              from: 'cnki_direct'
            }
          }
        } catch (error) {
          console.warn('知网直接下载失败:', error);
        }
      }
      
      // 根据格式生成下载内容
      let downloadContent = ''
      let filename = ''
      let mimeType = ''

      switch (format) {
        case 'pdf':
          // 获取PDF下载链接，添加认证头
          const fullTextResponse = await this.getFullText(id)
          if (fullTextResponse.success) {
            return {
              success: true,
              data: {
                url: fullTextResponse.data.url,
                filename: `${literature.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`,
                format: 'pdf'
              },
              message: 'PDF下载链接已生成'
            }
          } else {
            throw new Error('无法获取PDF下载链接')
          }

        case 'bibtex':
          // 生成BibTeX格式
          filename = `${literature.title.replace(/[^a-zA-Z0-9]/g, '_')}.bib`
          mimeType = 'application/x-bibtex'
          downloadContent = this.generateBibTeX(literature)
          break

        case 'ris':
          // 生成RIS格式
          filename = `${literature.title.replace(/[^a-zA-Z0-9]/g, '_')}.ris`
          mimeType = 'application/x-research-info-systems'
          downloadContent = this.generateRIS(literature)
          break

        default:
          throw new Error('不支持的下载格式')
      }

      // 创建下载链接
      const blob = new Blob([downloadContent], { type: mimeType })
      const url = URL.createObjectURL(blob)
      
      return {
        success: true,
        data: {
          url: url,
          filename: filename,
          format: format
        },
        message: `${format.toUpperCase()}格式下载已准备`
      }

    } catch (error) {
      console.error('文献下载失败:', error)
      return {
        success: false,
        data: null,
        message: error.message || '文献下载失败'
      }
    }
  }

  static async downloadWithCUFEAccess(paper, format = 'pdf') {
    // 总是尝试调用真实的图书馆API下载，无论是否开发环境
    if (import.meta.env.DEV) {
      console.log('开发环境：尝试调用真实图书馆API下载');
      // 保留尝试真实API的逻辑
    }
    
    // 中央财经大学图书馆代理下载
    const proxyUrl = `http://lib.cufe.edu.cn/cnki-proxy/download`;
    
    try {
      // 使用AbortController防止请求超时
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CUFE-Download': 'true',
          'Accept': this.getMimeType(format)
        },
        body: JSON.stringify({
          paperId: paper.id || paper.doi,
          format: format,
          title: paper.title,
          institution: '中央财经大学'
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const blob = await response.blob();
        const filename = this.getDownloadFilename(paper, format);
        
        return {
          content: blob,
          filename: filename,
          mimeType: this.getMimeType(format),
          format: format,
          source: '中央财经大学图书馆',
          isRealDownload: true
        };
      }
    } catch (error) {
      throw new Error(`图书馆下载失败: ${error.message}`);
    }
    
    return null;
  }
  
  static getMimeType(format) {
    const mimeTypes = {
      'pdf': 'application/pdf',
      'bibtex': 'application/x-bibtex', 
      'ris': 'application/x-research-info-systems'
    };
    return mimeTypes[format] || 'application/octet-stream';
  }
  
  static getDownloadFilename(paper, format) {
    const safeTitle = paper.title.replace(/[^\w\d]/g, '_').substring(0, 50);
    const extensions = {
      'pdf': 'pdf',
      'bibtex': 'bib',
      'ris': 'ris'
    };
    return `CUFE_${safeTitle}_${paper.year}.${extensions[format]}`;
  }

  // 生成BibTeX格式
  static generateBibTeX(literature) {
    const entryType = literature.type === 'journal' ? 'article' : 
                     literature.type === 'book' ? 'book' : 'misc'
    
    let bibtex = `@${entryType}{${literature.id.replace(/[^a-zA-Z0-9]/g, '_')},\n`
    bibtex += `  title = {${literature.title}},\n`
    
    if (literature.authors && literature.authors.length > 0) {
      bibtex += `  author = {${literature.authors.join(' and ')}},\n`
    }
    
    if (literature.journal) {
      bibtex += `  journal = {${literature.journal}},\n`
    }
    
    if (literature.year) {
      bibtex += `  year = {${literature.year}},\n`
    }
    
    if (literature.volume) {
      bibtex += `  volume = {${literature.volume}},\n`
    }
    
    if (literature.issue) {
      bibtex += `  number = {${literature.issue}},\n`
    }
    
    if (literature.pages) {
      bibtex += `  pages = {${literature.pages}},\n`
    }
    
    if (literature.doi) {
      bibtex += `  doi = {${literature.doi}},\n`
    }
    
    bibtex += `}\n`
    
    return bibtex
  }

  // 生成RIS格式
  static generateRIS(literature) {
    let ris = ''
    
    // RIS格式头部
    ris += `TY  - ${literature.type === 'journal' ? 'JOUR' : 
                     literature.type === 'book' ? 'BOOK' : 'GEN'}\n`
    
    ris += `TI  - ${literature.title}\n`
    
    if (literature.authors && literature.authors.length > 0) {
      literature.authors.forEach(author => {
        ris += `AU  - ${author}\n`
      })
    }
    
    if (literature.journal) {
      ris += `JO  - ${literature.journal}\n`
    }
    
    if (literature.year) {
      ris += `PY  - ${literature.year}\n`
    }
    
    if (literature.volume) {
      ris += `VL  - ${literature.volume}\n`
    }
    
    if (literature.issue) {
      ris += `IS  - ${literature.issue}\n`
    }
    
    if (literature.pages) {
      ris += `SP  - ${literature.pages}\n`
    }
    
    if (literature.doi) {
      ris += `DO  - ${literature.doi}\n`
    }
    
    ris += `ER  - \n`
    
    return ris
  }
  
  // CrossRef文献详情获取
  static async getCrossRefDetail(doi) {
    try {
      const response = await axios.get(`${ACADEMIC_APIS.CROSSREF.baseURL}${ACADEMIC_APIS.CROSSREF.endpoints.works}/${doi}`, {
        timeout: 10000
      })
      
      if (response.data && response.data.message) {
        const item = response.data.message
        const detail = {
          id: `CROSSREF_${doi}`,
          title: item.title ? item.title[0] : '无标题',
          authors: item.author ? item.author.map(author => 
            `${author.given || ''} ${author.family || ''}`.trim()
          ) : [],
          journal: item['container-title'] ? item['container-title'][0] : '未知期刊',
          year: item.created ? new Date(item.created['date-time']).getFullYear() : new Date().getFullYear(),
          volume: item.volume,
          issue: item.issue,
          pages: item.page,
          keywords: item.subject || [],
          abstract: item.abstract || '暂无摘要',
          citations: item['is-referenced-by-count'] || 0,
          doi: item.DOI,
          url: item.URL,
          type: 'journal',
          source: 'CrossRef',
          fullText: '全文内容需要访问原始期刊网站获取',
          references: item.reference ? item.reference.map(ref => 
            `${ref.author || ''}. ${ref.title || ''}. ${ref.journal || ''}, ${ref.year || ''}.`
          ) : []
        }
        
        return {
          success: true,
          data: detail,
          message: '从CrossRef获取文献详情成功'
        }
      }
      
      return {
        success: false,
        data: null,
        message: '文献不存在'
      }
      
    } catch (error) {
      console.error('CrossRef详情获取失败:', error)
      throw error
    }
  }
  
  // arXiv文献详情获取
  static async getArXivDetail(arxivId) {
    try {
      const params = {
        id_list: arxivId,
        max_results: 1
      }
      
      const response = await axios.get(`${ACADEMIC_APIS.ARXIV.baseURL}${ACADEMIC_APIS.ARXIV.endpoints.query}`, {
        params: params,
        timeout: 10000
      })
      
      // 使用DOMParser解析arXiv的XML响应
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(response.data, 'text/xml')
      
      const entries = xmlDoc.getElementsByTagName('entry')
      const entry = entries[0]
      
      if (entry) {
        const titleElement = entry.getElementsByTagName('title')[0]
        const title = titleElement ? titleElement.textContent : '无标题'
        
        const authorElements = entry.getElementsByTagName('author')
        const authors = []
        for (let j = 0; j < authorElements.length; j++) {
          const nameElement = authorElements[j].getElementsByTagName('name')[0]
          if (nameElement) {
            authors.push(nameElement.textContent)
          }
        }
        
        const summaryElement = entry.getElementsByTagName('summary')[0]
        const abstract = summaryElement ? summaryElement.textContent : '暂无摘要'
        
        const publishedElement = entry.getElementsByTagName('published')[0]
        const published = publishedElement ? publishedElement.textContent : null
        const year = published ? new Date(published).getFullYear() : new Date().getFullYear()
        
        const detail = {
          id: `ARXIV_${arxivId}`,
          title: title.replace(/\\n/g, ' '),
          authors: authors,
          journal: 'arXiv预印本',
          year: year,
          abstract: abstract.replace(/\\n/g, ' '),
          doi: arxivId,
          url: `https://arxiv.org/abs/${arxivId}`,
          type: 'preprint',
          source: 'arXiv',
          fullText: '全文内容可以从arXiv网站下载PDF版本',
          references: [] // arXiv预印本通常不包含参考文献列表
        }
        
        return {
          success: true,
          data: detail,
          message: '从arXiv获取文献详情成功'
        }
      } else {
        return {
          success: false,
          data: null,
          message: '文献不存在'
        }
      }
      
    } catch (error) {
      console.error('arXiv详情获取失败:', error)
      throw error
    }
  }
  
  // 模拟数据详情获取（备用方案）
  static async getMockDetail(id) {
    await new Promise(resolve => setTimeout(resolve, 500))
    
    const mockDetails = {
      'CNKI_001': {
        id: 'CNKI_001',
        title: '深度学习在自然语言处理中的应用研究',
        authors: ['张明', '李华'],
        institution: '清华大学计算机系',
        journal: '计算机学报',
        year: 2023,
        volume: 46,
        issue: 3,
        pages: '456-468',
        keywords: ['深度学习', '自然语言处理', '神经网络'],
        abstract: '本文综述了深度学习在自然语言处理领域的应用现状和发展趋势。首先介绍了深度学习的基本原理和主要模型，然后详细分析了其在机器翻译、文本分类、情感分析等任务中的应用。最后讨论了当前面临的挑战和未来发展方向。',
        citations: 128,
        downloads: 542,
        doi: '10.12345/j.cnki.123456',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=JSJX202303005&v=',
        type: 'journal',
        source: '模拟数据',
        fullText: '本文详细内容...（此处为完整的论文内容）',
        references: [
          'Goodfellow I, Bengio Y, Courville A. Deep Learning. MIT Press, 2016.',
          'Vaswani A, et al. Attention is All You Need. NIPS, 2017.',
          'Devlin J, et al. BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding. NAACL, 2019.'
        ]
      },
      'CNKI_002': {
        id: 'CNKI_002',
        title: '人工智能技术在医疗诊断中的最新进展',
        authors: ['王强', '刘敏', '陈刚'],
        institution: '北京大学医学部',
        journal: '中华医学杂志',
        year: 2023,
        volume: 103,
        issue: 15,
        pages: '1125-1132',
        keywords: ['人工智能', '医疗诊断', '图像识别', '深度学习'],
        abstract: '近年来，人工智能技术在医疗诊断领域取得了显著进展。本文综述了AI在医学影像分析、病理诊断、辅助决策等方面的应用，分析了当前技术的优势和局限性，并展望了未来的发展方向。',
        citations: 89,
        downloads: 421,
        doi: '10.12345/j.cnki.234567',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2023&filename=ZHYY202315001&v=',
        type: 'journal',
        source: '模拟数据',
        fullText: '本文详细内容...（此处为完整的论文内容）',
        references: [
          'Litjens G, et al. A survey on deep learning in medical image analysis. Medical Image Analysis, 2017.',
          'Esteva A, et al. Dermatologist-level classification of skin cancer with deep neural networks. Nature, 2017.',
          'Rajkomar A, et al. Scalable and accurate deep learning with electronic health records. NPJ Digital Medicine, 2018.'
        ]
      },
      'CNKI_003': {
        id: 'CNKI_003',
        title: '大数据环境下的知识图谱构建技术研究',
        authors: ['赵磊', '孙伟'],
        institution: '中科院计算所',
        journal: '软件学报',
        year: 2022,
        volume: 33,
        issue: 8,
        pages: '2876-2890',
        keywords: ['知识图谱', '大数据', '实体识别', '关系抽取'],
        abstract: '随着大数据时代的到来，知识图谱作为重要的知识表示和管理工具得到了广泛关注。本文系统分析了大数据环境下知识图谱构建的关键技术，包括数据获取、信息抽取、知识融合等，并介绍了典型应用案例。',
        citations: 203,
        downloads: 678,
        doi: '10.12345/j.cnki.345678',
        url: 'https://kns.cnki.net/KCMS/detail/detail.aspx?dbcode=CJFD&dbname=CJFDLAST2022&filename=RJXB202208002&v=',
        type: 'journal',
        source: '模拟数据',
        fullText: '本文详细内容...（此处为完整的论文内容）',
        references: [
          'Bollacker K, et al. Freebase: a collaboratively created graph database for structuring human knowledge. SIGMOD, 2008.',
          'Suchanek F M, Kasneci G, Weikum G. YAGO: a core of semantic knowledge. WWW, 2007.',
          'Auer S, et al. DBpedia: A nucleus for a web of open data. ISWC, 2007.'
        ]
      }
    }
    
    const detail = mockDetails[id]
    if (detail) {
      return {
        success: true,
        data: detail,
        message: '获取文献详情成功（模拟数据）'
      }
    } else {
      return {
        success: false,
        data: null,
        message: '文献不存在'
      }
    }
  }
}

export default CNKIService