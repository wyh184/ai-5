// 由于文件结构复杂且可能存在隐藏问题，我们创建一个临时的简单版本来测试构建
// AI服务配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

// AI提供商配置
export const AI_PROVIDERS = {
  LOCAL: {
    name: '本地服务',
    baseURL: API_BASE_URL,
    endpoints: {
      generate: '/ai/generate',
      analyze: '/ai/analyze'
    }
  },
  OPENAI: {
    name: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    endpoints: {
      chat: '/chat/completions'
    }
  },
  CLAUDE: {
    name: 'Claude',
    baseURL: 'https://api.anthropic.com/v1',
    endpoints: {
      messages: '/messages'
    }
  }
};

// 获取当前AI提供商
function getCurrentProvider() {
  const providerKey = localStorage.getItem('ai_provider') || import.meta.env.VITE_AI_PROVIDER || 'LOCAL';
  return AI_PROVIDERS[providerKey] || AI_PROVIDERS.LOCAL;
}

// 获取API密钥
function getAPIKey() {
  return localStorage.getItem('api_key') || import.meta.env.VITE_API_KEY;
}

// 构建请求头
function buildHeaders() {
  const headers = {
    'Content-Type': 'application/json'
  };
  
  const apiKey = getAPIKey();
  const provider = getCurrentProvider();
  
  if (apiKey) {
    if (provider === AI_PROVIDERS.OPENAI) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    } else if (provider === AI_PROVIDERS.CLAUDE) {
      headers['Authorization'] = `Bearer ${apiKey}`;
      headers['anthropic-version'] = '2023-06-01';
    }
  }
  
  return headers;
}

// 模拟AI响应数据
const mockAIResponses = {
  generateContent: {
    title: {
      content: '人工智能在医疗诊断中的应用研究'
    },
    abstract: {
      content: '本研究探讨了人工智能技术在医疗诊断领域的应用现状、挑战与未来发展趋势。通过对深度学习算法在医学影像识别、疾病预测等方面的应用案例分析，本研究发现AI技术能够显著提高诊断准确率，降低误诊率，但同时也面临数据隐私、算法透明度等伦理和技术挑战。'
    },
    keywords: {
      content: '人工智能 医疗诊断 深度学习 医学影像 伦理挑战'
    },
    introduction: {
      content: '随着人工智能技术的快速发展，其在医疗健康领域的应用日益广泛。特别是深度学习算法在医学影像分析、疾病预测等方面展现出巨大潜力。本文旨在系统梳理AI技术在医疗诊断中的应用现状，分析其优势与局限性，并探讨未来发展方向。'
    },
    methodology: {
      content: '本研究采用文献综述与案例分析相结合的方法。首先，通过检索PubMed、IEEE Xplore等数据库，收集近五年来关于AI医疗诊断的相关研究文献，建立文献库。其次，选取10个具有代表性的AI医疗诊断应用案例，对其技术路线、准确率、应用效果等进行深入分析。最后，通过专家访谈法，收集医疗AI领域专家对技术发展趋势的见解。'
    },
    results: {
      content: '研究结果表明，AI技术在医学影像识别领域表现优异，特别是在肺结节检测、乳腺癌筛查等方面，准确率已达到或超过人类专家水平。在疾病预测方面，基于机器学习的预测模型能够提前数月甚至数年预测某些慢性疾病的发病风险。然而，研究也发现，AI系统在处理罕见病例、复杂病例时仍存在局限性，且不同人群、不同设备采集的数据可能导致算法性能差异。'
    },
    conclusion: {
      content: '本研究证实了人工智能技术在医疗诊断领域的巨大潜力，但同时也指出了当前发展面临的技术和伦理挑战。未来，AI医疗诊断系统需要在提高算法鲁棒性、确保数据隐私安全、增强算法透明度等方面继续改进。更重要的是，AI技术应被视为医生的辅助工具，而非替代者，两者协同工作才能最大化提升医疗服务质量。'
    }
  },
  analyzePaper: {
    evaluation: {
      content: '论文整体结构清晰，论证充分，研究方法科学合理。但存在以下几点可以改进的地方：1）文献综述部分可以更加系统全面；2）实验数据的统计分析方法可以更加严谨；3）对研究局限性的讨论不够深入；4）结论部分可以进一步强化对实际应用的指导意义。'
    },
    suggestions: {
      content: '1. 建议扩充文献综述范围，纳入更多最新研究成果；\n2. 可考虑使用更多元的统计分析方法，如信度和效度检验；\n3. 深入讨论算法在不同人群、不同场景下的泛化能力；\n4. 增加与现有医疗实践的对比分析，强化实用价值；\n5. 对未来研究方向的建议可以更加具体明确。'
    },
    structure: {
      content: '论文结构基本符合学术规范，但章节之间的逻辑衔接可以进一步加强。建议在引言部分明确提出研究问题和研究目标；方法部分详细说明数据采集和分析过程；结果部分增加图表可视化，提高可读性；讨论部分将研究结果与已有文献进行系统对比。'
    }
  }
};

// 论文结构建议
const structureSuggestions = [
  {
    title: '研究背景',
    description: '介绍研究领域的现状、存在的问题和研究意义',
    suggestions: [
      '简述领域发展历史和现状',
      '明确指出当前研究中的不足',
      '阐述本研究的理论和实践意义'
    ]
  },
  {
    title: '文献综述',
    description: '系统梳理相关研究文献，建立理论基础',
    suggestions: [
      '按照研究主题或时间顺序组织文献',
      '分析不同研究的方法、结论和局限性',
      '指出研究空白和本研究的创新点'
    ]
  },
  {
    title: '研究方法',
    description: '详细说明研究设计、数据采集和分析方法',
    suggestions: [
      '明确研究对象和样本选择标准',
      '详细描述研究工具和实验设计',
      '说明数据处理和分析方法'
    ]
  },
  {
    title: '研究结果',
    description: '客观呈现研究数据和分析结果',
    suggestions: [
      '使用图表展示关键数据',
      '按照逻辑顺序组织结果',
      '提供统计显著性检验结果'
    ]
  },
  {
    title: '讨论',
    description: '分析研究结果，解释其理论和实践意义',
    suggestions: [
      '将结果与已有研究进行对比分析',
      '探讨结果的可能解释',
      '讨论研究的局限性'
    ]
  },
  {
    title: '结论与展望',
    description: '总结研究发现，提出实践建议和未来研究方向',
    suggestions: [
      '简明扼要地总结主要研究发现',
      '提出具体的实践建议',
      '指出未来研究的方向和问题'
    ]
  }
];

// 延迟函数
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// AI服务
// AI内容生成服务
export const AIService = {
  // 生成论文内容建议
  async generateContent(section, prompt, context = {}) {
    const provider = getCurrentProvider();
    const apiKey = getAPIKey();
    
    try {
      // 如果有API密钥，使用真实API
      if (apiKey && provider !== AI_PROVIDERS.LOCAL) {
        let requestBody = {};
        let endpoint = '';
        
        if (provider === AI_PROVIDERS.OPENAI) {
          endpoint = provider.endpoints.chat;
          requestBody = {
            model: 'gpt-4',
            messages: [
              {
                role: 'system',
                content: `你是一个专业的学术写作助手，专门帮助研究人员撰写高质量的学术论文。请根据用户提供的章节和提示，生成符合学术规范的论文内容。`
              },
              {
                role: 'user',
                content: `请为论文的${section}部分生成内容。提示：${prompt}。上下文信息：${JSON.stringify(context)}`
              }
            ],
            temperature: 0.7
          };
        } else if (provider === AI_PROVIDERS.CLAUDE) {
          endpoint = provider.endpoints.messages;
          requestBody = {
            model: 'claude-3-sonnet-20240229',
            max_tokens: 2000,
            messages: [
              {
                role: 'user',
                content: `请为论文的${section}部分生成内容。提示：${prompt}。上下文信息：${JSON.stringify(context)}`
              }
            ]
          };
        }
        
        // 添加超时处理
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('请求超时')), 30000)
        );
        
        const response = await Promise.race([
          fetch(`${provider.baseURL}${endpoint}`, {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify(requestBody)
          }),
          timeoutPromise
        ]);
        
        if (!response.ok) {
          throw new Error(`AI服务请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (provider === AI_PROVIDERS.OPENAI) {
          return data.choices[0].message.content;
        } else if (provider === AI_PROVIDERS.CLAUDE) {
          return data.content[0].text;
        }
      }
      
      // 如果没有API密钥或使用本地服务，尝试本地API
      try {
        const response = await fetch(`${provider.baseURL}${provider.endpoints.generate}`, {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            section,
            prompt,
            context
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          return data.content;
        }
      } catch (localError) {
        console.warn('本地AI服务不可用，自动切换到模拟数据模式');
      }
      
      // 备用方案：模拟响应 - 确保始终返回有效的模拟数据
      await delay(1500); // 减少延迟以提高用户体验
      return mockAIResponses.generateContent[section] || {
        content: 'AI生成了一些建议内容...',
        isMockData: true,
        provider: '模拟数据'
      };
    } catch (error) {
      console.error('AI内容生成失败，自动切换到模拟数据模式:', error);
      // 降级到模拟数据，并明确标识这是模拟数据
      await delay(1500);
      const mockData = mockAIResponses.generateContent[section];
      if (typeof mockData === 'object') {
        return {
          ...mockData,
          isMockData: true,
          provider: '模拟数据'
        };
      }
      return {
        content: mockData || 'AI生成了一些建议内容...',
        isMockData: true,
        provider: '模拟数据'
      };
    }
  },

  // 分析论文质量 - 增强版
  async analyzePaper(paperContent) {
    const provider = getCurrentProvider();
    const apiKey = getAPIKey();
    
    try {
      // 如果有API密钥，使用真实API
      if (apiKey && provider !== AI_PROVIDERS.LOCAL) {
        let requestBody = {};
        let endpoint = '';
        
        if (provider === AI_PROVIDERS.OPENAI) {
          endpoint = provider.endpoints.chat;
          requestBody = {
            model: 'gpt-4',
            messages: [
              {
                role: 'system',
                content: `你是一位学术论文评审专家，擅长对各类学术论文进行全面、客观、专业的评价。请对用户提供的论文内容进行深入分析，并提供建设性的改进建议。`
              },
              {
                role: 'user',
                content: `请对以下论文内容进行全面分析和评价，包括整体质量评估、具体改进建议和结构优化建议。\n\n论文内容：\n${JSON.stringify(paperContent)}`
              }
            ],
            temperature: 0.3
          };
        } else if (provider === AI_PROVIDERS.CLAUDE) {
          endpoint = provider.endpoints.messages;
          requestBody = {
            model: 'claude-3-sonnet-20240229',
            max_tokens: 3000,
            messages: [
              {
                role: 'user',
                content: `请对以下论文内容进行全面分析和评价，包括整体质量评估、具体改进建议和结构优化建议。\n\n论文内容：\n${JSON.stringify(paperContent)}`
              }
            ]
          };
        }
        
        // 添加超时处理
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('请求超时')), 60000)
        );
        
        const response = await Promise.race([
          fetch(`${provider.baseURL}${endpoint}`, {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify(requestBody)
          }),
          timeoutPromise
        ]);
        
        if (!response.ok) {
          throw new Error(`AI服务请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        let analysisContent = '';
        
        if (provider === AI_PROVIDERS.OPENAI) {
          analysisContent = data.choices[0].message.content;
        } else if (provider === AI_PROVIDERS.CLAUDE) {
          analysisContent = data.content[0].text;
        }
        
        // 尝试结构化分析结果
        try {
          return JSON.parse(analysisContent);
        } catch (parseError) {
          // 如果解析失败，返回原始内容
          return {
            evaluation: { content: analysisContent },
            suggestions: { content: '建议根据分析结果进行针对性改进' },
            structure: { content: '建议优化论文结构以提高逻辑性' }
          };
        }
      }
      
      // 如果没有API密钥或使用本地服务，尝试本地API
      try {
        const response = await fetch(`${provider.baseURL}${provider.endpoints.analyze}`, {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({ paperContent })
        });
        
        if (response.ok) {
          const data = await response.json();
          return data;
        }
      } catch (localError) {
        console.warn('本地AI服务不可用，自动切换到模拟数据模式');
      }
      
      // 备用方案：返回模拟分析结果
      await delay(2000);
      return {
        ...mockAIResponses.analyzePaper,
        isMockData: true,
        provider: '模拟数据'
      };
    } catch (error) {
      console.error('论文分析失败，自动切换到模拟数据模式:', error);
      // 降级到模拟数据
      await delay(2000);
      return {
        ...mockAIResponses.analyzePaper,
        isMockData: true,
        provider: '模拟数据'
      };
    }
  },

  // 获取论文结构建议
  getStructureSuggestions() {
    return structureSuggestions;
  },

  // 保存用户配置
  saveConfiguration(provider, apiKey) {
    try {
      if (provider) {
        localStorage.setItem('ai_provider', provider);
      }
      if (apiKey) {
        localStorage.setItem('api_key', apiKey);
      } else {
        localStorage.removeItem('api_key');
      }
      return { success: true, message: '配置保存成功' };
    } catch (error) {
      console.error('配置保存失败:', error);
      return { success: false, message: '配置保存失败' };
    }
  },
  
  // 获取当前配置
  getCurrentConfiguration() {
    return {
      provider: localStorage.getItem('ai_provider') || import.meta.env.VITE_AI_PROVIDER || 'LOCAL',
      hasApiKey: !!getAPIKey()
    };
  }
};

// 工具函数
export const Utils = {
  // 字数统计
  countWords(text) {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  },

  // 字符统计
  countCharacters(text) {
    return text ? text.length : 0;
  },

  // 格式化文本
  formatText(text) {
    if (!text) return '';
    return text
      .replace(/\s+/g, ' ') // 合并多余空格
      .replace(/\n\s*\n/g, '\n\n') // 规范段落间距
      .trim();
  },

  // 生成摘要
  generateSummary(text, maxLength = 200) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    
    return text.substring(0, maxLength) + '...';
  },

  // 检测语言
  detectLanguage(text) {
    if (!text) return 'unknown';
    
    // 简单的中英文检测
    const chineseRegex = /[\u4e00-\u9fff]/;
    const englishRegex = /[a-zA-Z]/;
    
    if (chineseRegex.test(text) && englishRegex.test(text)) {
      return 'mixed';
    } else if (chineseRegex.test(text)) {
      return 'chinese';
    } else if (englishRegex.test(text)) {
      return 'english';
    }
    
    return 'unknown';
  },

  // 保存到本地存储
  saveToLocalStorage(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('保存到本地存储失败:', error);
      return false;
    }
  },

  // 从本地存储读取
  loadFromLocalStorage(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('从本地存储读取失败:', error);
      return null;
    }
  },

  // 导出为Markdown
  exportToMarkdown(paperData) {
    const { title, abstract, keywords, introduction, methodology, results, conclusion } = paperData;
    
    return `# ${title}\n\n## 摘要\n${abstract}\n\n**关键词：** ${keywords}\n\n## 引言\n${introduction}\n\n## 方法\n${methodology}\n\n## 结果\n${results}\n\n## 结论\n${conclusion}\n\n---\n*生成时间：${new Date().toLocaleString()}*\n`;
  },

  // 导出为PDF（简化版本，实际需要使用pdf库）
  async exportToPDF(paperData) {
    // 这里应该使用如jsPDF等库来生成PDF
    // 目前返回markdown格式的内容
    return this.exportToMarkdown(paperData);
  }
};

export default {
  AIService,
  Utils
};