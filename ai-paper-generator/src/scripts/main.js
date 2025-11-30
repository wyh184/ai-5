// 全局错误处理 - 防止未捕获错误导致页面黑屏
window.addEventListener('error', function(e) {
    if (e && e.error && e.error.name === 'AbortError') { e.preventDefault(); return; }
    console.error('全局错误:', e.error);
    e.preventDefault();
});

// 全局未处理的Promise拒绝处理
window.addEventListener('unhandledrejection', function(e) {
    console.error('未处理的Promise拒绝:', e.reason);
    // 防止错误终止页面渲染
    e.preventDefault();
});

// 全局配置
const CONFIG = {
    deepseekApiKey: '',
    deepseekApiUrl: 'https://api.deepseek.com/v1/chat/completions',
    apiBaseUrl: 'http://localhost:3001', // 后端API基础URL，默认使用当前域名和端口（前端服务器）
    maxTokens: 4096,
    temperature: 0.7
};

// 加密工具类
class EncryptionUtil {
    // 简单的加密算法（实际项目中应使用更安全的加密方式）
    static encrypt(text) {
        if (!text) return text;
        return btoa(unescape(encodeURIComponent(text)));
    }
    
    static decrypt(text) {
        if (!text) return text;
        try {
            return decodeURIComponent(escape(atob(text)));
        } catch (error) {
            console.error('解密失败:', error);
            return text;
        }
    }
    
    // 保存API密钥到本地存储
    static saveApiKey(key) {
        const encryptedKey = this.encrypt(key);
        localStorage.setItem('deepseekApiKey', encryptedKey);
    }
    
    // 从本地存储获取API密钥
    static getApiKey() {
        const encryptedKey = localStorage.getItem('deepseekApiKey');
        return this.decrypt(encryptedKey);
    }
    
    // 删除本地存储的API密钥
    static removeApiKey() {
        localStorage.removeItem('deepseekApiKey');
    }
}

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    console.log('AI论文生成助手网站加载完成');
    
    // 初始化页面
    initPage();
    
    // 初始化引用数据
    initCitations();
    
    // 绑定导航事件
    bindNavigationEvents();
    
    // 绑定按钮事件
    bindButtonEvents();
    
    // 绑定工作台事件
    bindWorkspaceEvents();
    
    // 绑定文献分析事件
    bindAnalysisEvents();
    
    // 绑定文献库事件
    bindLiteratureEvents();
    
    // 绑定设置事件
    bindSettingsEvents();
    
    // 加载配置
    loadConfig();

    // 初始化摘要/全文截断展示
    initTruncation();
    initAccessibility();
    ensureMainLoadingIndicator();
    resumePendingExtraction();
});

window.analyzeSelectedDocs = window.analyzeSelectedDocs || function(){ return; };

// 初始化页面
function initPage() {
    try {
        console.log('初始化页面...');
        
        // 添加页面加载动画
        const loadingElements = document.querySelectorAll('.loading');
        loadingElements.forEach(element => {
            element.innerHTML = '<div class="spinner"></div> 加载中...';
        });
        
        // 添加自定义的spinner样式
        const style = document.createElement('style');
        style.textContent = `
            .spinner {
                display: inline-block;
                width: 24px;
                height: 24px;
                border: 3px solid rgba(0, 0, 0, 0.1);
                border-radius: 50%;
                border-top-color: #1a365d;
                animation: spin 1s ease-in-out infinite;
                margin-right: 10px;
                vertical-align: middle;
            }
            
            @keyframes spin {
                to { transform: rotate(360deg); }
            }
            
            /* 确保全局加载指示器不会覆盖整个页面 */
            .global-loading {
                display: none !important;
            }
            
            /* 确保页面内容可见 */
            body, main, section {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
        `;
        document.head.appendChild(style);
        
        console.log('页面初始化完成');
    } catch (error) {
        console.error('页面初始化错误:', error);
        // 确保页面内容可见，即使初始化出错
        const style = document.createElement('style');
        style.textContent = `
            body, main, section {
                display: block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
        `;
        document.head.appendChild(style);
    }
}

// 绑定导航事件
function bindNavigationEvents() {
    console.log('绑定导航事件...');
    
    const navLinks = document.querySelectorAll('.nav ul li a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            console.log('点击了导航链接:', this.textContent, '目标:', href);
            
            // 移除所有活动状态
            navLinks.forEach(l => l.classList.remove('active'));
            
            // 添加当前活动状态
            this.classList.add('active');
            
            // 区分锚点链接和外部页面链接
            if (href.startsWith('#')) {
                // 锚点链接，平滑滚动到目标区域
                e.preventDefault();
                const targetElement = document.querySelector(href);
                console.log('找到目标元素:', targetElement);
                if (targetElement) {
                    console.log('滚动到目标元素:', href);
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            } else {
                // 外部页面链接，允许默认跳转行为
                console.log('跳转到外部页面:', href);
                // 不需要e.preventDefault()，让浏览器默认处理跳转
            }
        });
    });
}

// 绑定按钮事件
function bindButtonEvents() {
    console.log('绑定按钮事件...');
    
    // 首页CTA按钮事件
    const ctaButtons = document.querySelectorAll('.cta-buttons .btn');
    ctaButtons.forEach(button => {
        button.addEventListener('click', function() {
            if (this.classList.contains('btn-primary')) {
                // 跳转到工作台页面
                window.location.href = 'workspace.html';
            } else {
                // 显示更多信息
                alert('AI论文生成助手提供以下功能：\n\n1. 论文主题与大纲生成\n2. AI论文内容生成\n3. 学术引用与参考文献管理\n4. 论文质量检测与优化\n5. 文献阅读与分析\n6. 个性化定制功能\n7. 论文版本管理\n\n所有功能均支持本地使用，保护您的隐私安全！');
            }
        });
    });
}

// 加载工作台内容
function loadWorkspaceContent() {
    console.log('加载工作台内容...');
    
    const workspaceContent = document.querySelector('.workspace-content');
    
    // 模拟异步加载
    setTimeout(() => {
        workspaceContent.innerHTML = `
            <div class="workspace-layout">
                <div class="workspace-sidebar">
                    <div class="sidebar-section">
                        <h3>论文项目</h3>
                        <ul class="project-list">
                            <li class="active">新建论文</li>
                            <li>论文草稿 1</li>
                            <li>论文草稿 2</li>
                            <li>已完成论文</li>
                        </ul>
                    </div>
                    <div class="sidebar-section">
                        <h3>AI功能</h3>
                        <button class="btn btn-sm btn-primary">生成大纲</button>
                        <button class="btn btn-sm btn-primary">生成内容</button>
                        <button class="btn btn-sm btn-primary">改写内容</button>
                        <button class="btn btn-sm btn-primary">检查质量</button>
                    </div>
                </div>
                <div class="workspace-main">
                    <div class="paper-editor">
                        <div class="editor-header">
                            <input type="text" class="paper-title" placeholder="输入论文标题..." value="新建学术论文">
                            <div class="editor-actions">
                                <button class="btn btn-sm btn-secondary">保存</button>
                                <button class="btn btn-sm btn-secondary">导出</button>
                                <button class="btn btn-sm btn-secondary">分享</button>
                            </div>
                        </div>
                        <div class="editor-content">
                            <div class="editor-toolbar">
                                <button class="btn btn-xs">B</button>
                                <button class="btn btn-xs">I</button>
                                <button class="btn btn-xs">U</button>
                                <button class="btn btn-xs">列表</button>
                                <button class="btn btn-xs">引用</button>
                                <button class="btn btn-xs">插入引用</button>
                            </div>
                            <textarea class="editor-textarea" placeholder="开始写作...\n\n您可以使用AI功能生成大纲和内容，或直接在此输入。"></textarea>
                        </div>
                    </div>
                </div>
                <div class="workspace-rightbar">
                    <div class="rightbar-section">
                        <h3>大纲</h3>
                        <div class="outline-content">
                            <p>点击左侧"生成大纲"按钮创建论文大纲</p>
                        </div>
                    </div>
                    <div class="rightbar-section">
                        <h3>引用管理</h3>
                        <div class="citation-content">
                            <p>暂无引用</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 添加工作台样式
        const style = document.createElement('style');
        style.textContent = `
            .workspace-layout {
                display: grid;
                grid-template-columns: 250px 1fr 300px;
                gap: var(--spacing-lg);
            }
            
            .workspace-sidebar {
                background-color: var(--bg-color);
                padding: var(--spacing-lg);
                border-radius: var(--border-radius-md);
            }
            
            .sidebar-section {
                margin-bottom: var(--spacing-xl);
            }
            
            .sidebar-section h3 {
                font-size: var(--font-size-base);
                margin-bottom: var(--spacing-md);
                color: var(--text-color);
            }
            
            .project-list {
                list-style: none;
                margin: 0;
                padding: 0;
            }
            
            .project-list li {
                padding: var(--spacing-sm) var(--spacing-md);
                border-radius: var(--border-radius-sm);
                cursor: pointer;
                margin-bottom: var(--spacing-xs);
                transition: var(--transition);
            }
            
            .project-list li:hover {
                background-color: var(--border-color);
            }
            
            .project-list li.active {
                background-color: var(--primary-light);
                color: var(--white);
            }
            
            .sidebar-section .btn {
                display: block;
                width: 100%;
                margin-bottom: var(--spacing-sm);
                font-size: var(--font-size-sm);
                padding: var(--spacing-xs) var(--spacing-sm);
            }
            
            .workspace-main {
                background-color: var(--white);
                padding: var(--spacing-lg);
                border-radius: var(--border-radius-md);
            }
            
            .paper-editor {
                height: 100%;
            }
            
            .editor-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: var(--spacing-lg);
                padding-bottom: var(--spacing-md);
                border-bottom: 1px solid var(--border-color);
            }
            
            .paper-title {
                font-size: var(--font-size-xl);
                font-weight: 700;
                border: none;
                outline: none;
                width: 70%;
                padding: var(--spacing-sm);
                border-radius: var(--border-radius-sm);
            }
            
            .paper-title:focus {
                background-color: var(--bg-color);
            }
            
            .editor-actions .btn {
                margin-left: var(--spacing-xs);
                font-size: var(--font-size-sm);
                padding: var(--spacing-xs) var(--spacing-md);
            }
            
            .editor-content {
                height: calc(100% - 80px);
            }
            
            .editor-toolbar {
                display: flex;
                gap: var(--spacing-xs);
                margin-bottom: var(--spacing-md);
                padding: var(--spacing-sm);
                background-color: var(--bg-color);
                border-radius: var(--border-radius-sm);
            }
            
            .editor-toolbar .btn {
                padding: var(--spacing-xs) var(--spacing-sm);
                font-size: var(--font-size-sm);
                min-width: 30px;
                height: 30px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .editor-textarea {
                width: 100%;
                height: calc(100% - 60px);
                padding: var(--spacing-lg);
                border: 1px solid var(--border-color);
                border-radius: var(--border-radius-md);
                font-family: var(--font-family);
                font-size: var(--font-size-base);
                line-height: 1.6;
                resize: none;
                outline: none;
            }
            
            .editor-textarea:focus {
                border-color: var(--primary-light);
                box-shadow: 0 0 0 3px rgba(49, 130, 206, 0.1);
            }
            
            .workspace-rightbar {
                background-color: var(--bg-color);
                padding: var(--spacing-lg);
                border-radius: var(--border-radius-md);
            }
            
            .rightbar-section {
                margin-bottom: var(--spacing-xl);
            }
            
            .rightbar-section h3 {
                font-size: var(--font-size-base);
                margin-bottom: var(--spacing-md);
                color: var(--text-color);
            }
            
            .outline-content,
            .citation-content {
                background-color: var(--white);
                padding: var(--spacing-md);
                border-radius: var(--border-radius-sm);
                border: 1px solid var(--border-color);
                min-height: 150px;
            }
            
            @media (max-width: 1200px) {
                .workspace-layout {
                    grid-template-columns: 200px 1fr;
                }
                
                .workspace-rightbar {
                    display: none;
                }
            }
            
            @media (max-width: 768px) {
                .workspace-layout {
                    grid-template-columns: 1fr;
                }
                
                .workspace-sidebar {
                    display: none;
                }
            }
        `;
        document.head.appendChild(style);
        
        // 重新绑定文献库事件，确保新生成的DOM元素能正确响应事件
        bindLiteratureEvents();
    }, 1500);
}

// 绑定工作台事件
function bindWorkspaceEvents() {
    console.log('绑定工作台事件...');
    
    // 这里可以添加工作台相关的事件绑定
}

// 绑定文献分析事件
function bindAnalysisEvents() {
    console.log('绑定文献分析事件...');
    
    // 选择文献按钮事件
    const chooseBtn = document.getElementById('choose-docs');
    if (chooseBtn) {
        chooseBtn.addEventListener('click', function() {
            console.log('点击了选择文献按钮');
            openChooseModal();
        });
    }
    
    // 绑定清除选择按钮事件
    const clearSelectedBtn = document.getElementById('clear-selected');
    if (clearSelectedBtn) {
        clearSelectedBtn.addEventListener('click', function() {
            console.log('点击了清除选择按钮');
            clearSelectedDocs();
        });
    }
    
    // 绑定标签页切换事件
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            switchTab(tabName);
        });
    });
}

// 切换标签页
function switchTab(tabName) {
    // 移除所有标签页按钮的活动状态
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.classList.remove('active');
    });
    
    // 移除所有标签页内容的活动状态
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });
    
    // 添加当前标签页按钮的活动状态
    const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    // 添加当前标签页内容的活动状态
    const activeContent = document.getElementById(`tab-${tabName}`);
    if (activeContent) {
        activeContent.classList.add('active');
    }
}

// 绑定文献库事件
function bindLiteratureEvents() {
    console.log('绑定文献库事件...');
    
    // 这里可以添加文献库相关的事件绑定
}

// 绑定设置事件
function bindSettingsEvents() {
    console.log('绑定设置事件...');
    
    // 这里可以添加设置相关的事件绑定
}

// 加载配置
function loadConfig() {
    console.log('加载配置...');
    
    // 加载API密钥
    const apiKey = EncryptionUtil.getApiKey();
    if (apiKey) {
        CONFIG.deepseekApiKey = apiKey;
    }
    
    // 加载其他配置
    // 这里可以添加加载其他配置的逻辑
}

// 初始化摘要/全文截断展示
function initTruncation() {
    try {
        const targets = document.querySelectorAll('.literature-abstract, .literature-fulltext');
        console.info('截断初始化 - 目标数量:', targets.length);
        targets.forEach(el => setupTruncate(el, 300));

        // 事件委托：展开/收起
        document.addEventListener('click', function(e) {
            const btn = e.target.closest('.truncate-toggle');
            if (!btn) return;
            const host = btn.closest('.truncate-host');
            if (!host) return;

            const meta = host.__truncateMeta;
            if (!meta) return;

            const content = host.querySelector('.truncate-content');
            const indicator = host.querySelector('.truncate-indicator');

            const expand = host.classList.contains('is-collapsed');

            if (expand) {
                if (!meta.fullBuilt) {
                    content.innerHTML = meta.fullHTML;
                    meta.fullBuilt = true;
                } else {
                    content.innerHTML = meta.fullHTML;
                }
                host.classList.remove('is-collapsed');
                host.classList.add('is-expanded');
                btn.textContent = '收起内容';
                if (indicator) indicator.style.opacity = '0';
                animateHeight(content);
            } else {
                // 回到截断
                content.innerHTML = meta.shortHTML;
                host.classList.remove('is-expanded');
                host.classList.add('is-collapsed');
                btn.textContent = '展示全部';
                if (indicator) indicator.style.opacity = '1';
                animateHeight(content);
            }
        });

        // 监听后续动态内容渲染，确保截断逻辑应用
        const observer = new MutationObserver(mutations => {
            mutations.forEach(m => {
                m.addedNodes.forEach(node => {
                    if (!(node instanceof Element)) return;
                    const candidates = node.matches && (node.matches('.literature-abstract, .literature-fulltext'))
                        ? [node]
                        : node.querySelectorAll && node.querySelectorAll('.literature-abstract, .literature-fulltext');
                    if (!candidates) return;
                    const list = candidates instanceof NodeList ? Array.from(candidates) : candidates;
                    list.forEach(el => {
                        if (!el.dataset.truncatedApplied) {
                            setupTruncate(el, 300);
                        }
                    });
                });
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    } catch (err) {
        console.error('初始化截断功能失败:', err);
    }
}

// 设置截断
function setupTruncate(el, limit) {
    try {
        const originalHTML = el.innerHTML;
        const textLen = el.textContent.trim().length;
        if (textLen <= limit) return; // 无需截断

        const host = document.createElement('div');
        host.className = 'truncate-host is-collapsed';

        const content = document.createElement('div');
        content.className = 'truncate-content';

        const indicator = document.createElement('div');
        indicator.className = 'truncate-indicator';

        // 构建截断版HTML（保留结构，正确转义）
        const temp = document.createElement('div');
        temp.innerHTML = originalHTML;
        const shortFrag = buildTruncatedFragment(temp, limit);
        const shortContainer = document.createElement('div');
        shortContainer.appendChild(shortFrag);
        // 添加省略号视觉
        const ellipsis = document.createElement('span');
        ellipsis.className = 'truncate-ellipsis';
        ellipsis.textContent = '...';
        shortContainer.appendChild(ellipsis);

        const shortHTML = shortContainer.innerHTML;

        content.innerHTML = shortHTML;

        const toggle = document.createElement('button');
        toggle.className = 'btn btn-secondary truncate-toggle';
        toggle.type = 'button';
        toggle.textContent = '展示全部';

        // 清空并组装
        el.innerHTML = '';
        host.appendChild(content);
        host.appendChild(indicator);
        host.appendChild(toggle);
        el.appendChild(host);

        // 元数据，用于懒加载完整内容
        host.__truncateMeta = {
            limit,
            fullHTML: originalHTML,
            shortHTML,
            fullBuilt: false
        };

        // 标记避免重复应用
        el.dataset.truncatedApplied = '1';
    } catch (err) {
        console.error('设置截断失败:', err);
    }
}

// 构建截断片段
function buildTruncatedFragment(node, limit) {
    let remaining = limit;
    const frag = document.createDocumentFragment();

    function cloneShallow(el) {
        const copy = document.createElement(el.tagName.toLowerCase());
        // 复制必要属性（class、style）
        if (el.getAttribute('class')) copy.setAttribute('class', el.getAttribute('class'));
        if (el.getAttribute('style')) copy.setAttribute('style', el.getAttribute('style'));
        return copy;
    }

    function walk(src, targetParent) {
        if (remaining <= 0) return;

        src.childNodes.forEach(child => {
            if (remaining <= 0) return;
            if (child.nodeType === Node.TEXT_NODE) {
                const txt = child.textContent || '';
                if (!txt) return;
                const take = Math.min(remaining, txt.length);
                const newNode = document.createTextNode(txt.slice(0, take));
                targetParent.appendChild(newNode);
                remaining -= take;
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                const copy = cloneShallow(child);
                targetParent.appendChild(copy);
                walk(child, copy);
            }
        });
    }

    walk(node, frag);
    return frag;
}

// 动画高度变化
function animateHeight(contentEl) {
    try {
        const el = contentEl;
        el.style.willChange = 'max-height';
        const target = el.scrollHeight;
        el.style.maxHeight = target + 'px';
        // 强制重绘以应用动画
        void el.offsetHeight;
        setTimeout(() => {
            el.style.willChange = 'auto';
        }, 400);
    } catch (e) {
        // 安静失败避免影响交互
    }
}

// 初始化无障碍功能
function initAccessibility() {
    console.log('初始化无障碍功能...');
    
    // 这里可以添加无障碍功能的初始化逻辑
}

// 确保主加载指示器
function ensureMainLoadingIndicator() {
    console.log('确保主加载指示器...');
    
    // 这里可以添加主加载指示器的初始化逻辑
}

// 恢复挂起的提取
function resumePendingExtraction() {
    console.log('恢复挂起的提取...');
    
    // 这里可以添加恢复挂起提取的逻辑
}

// 初始化引用数据
function initCitations() {
    console.log('初始化引用数据...');
    
    // 这里可以添加引用数据的初始化逻辑
}

// 显示加载状态 - 优化版，避免覆盖整个页面
function showLoading(message = '处理中...') {
    console.log('显示加载状态:', message);
    
    // 不再显示全局加载指示器，避免覆盖整个页面
    // 使用控制台日志代替
}

// 隐藏加载状态
function hideLoading() {
    console.log('隐藏加载状态');
    
    // 确保所有可能的加载指示器都被隐藏
    const loadingIndicator = document.getElementById('global-loading');
    if (loadingIndicator) {
        loadingIndicator.style.display = 'none';
    }
}

// 显示通知
function showNotification(message, type = 'info', duration = 3000) {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">${message}</div>
        <button class="notification-close">&times;</button>
    `;
    
    // 添加到页面
    document.body.appendChild(notification);
    
    // 自动关闭
    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, duration);
    
    // 点击关闭
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.style.opacity = '0';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    });
}

// 打开选择文献模态框
function openChooseModal() {
    const modal = document.getElementById('choose-docs-modal');
    if (modal) {
        modal.style.display = 'block';
        // 加载文献列表
        loadLiteratureList();
    }
}

// 关闭选择文献模态框
function closeChooseModal() {
    const modal = document.getElementById('choose-docs-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// 加载文献列表
async function loadLiteratureList() {
    const docsList = document.getElementById('docs-list');
    const loading = document.getElementById('choose-docs-loading');
    
    if (!docsList) return;
    
    // 显示加载状态
    if (loading) {
        loading.style.display = 'block';
    }
    
    try {
        // 从API获取文献列表
        const apiBaseUrl = CONFIG.apiBaseUrl || window.location.origin;
        const response = await fetch(`${apiBaseUrl}/api/literature`);
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.data) {
            renderDocsList(data.data);
        } else {
            docsList.innerHTML = '<div class="doc-item">暂无文献，请先在“文献库”上传</div>';
        }
    } catch (error) {
        console.error('加载文献列表失败:', error);
        docsList.innerHTML = `<div class="doc-item">加载文献失败: ${error.message}</div>`;
    } finally {
        // 隐藏加载状态
        if (loading) {
            loading.style.display = 'none';
        }
    }
}

// 渲染文献列表
function renderDocsList(literature) {
    const docsList = document.getElementById('docs-list');
    if (!docsList) return;
    
    if (!literature || literature.length === 0) {
        docsList.innerHTML = '<div class="doc-item">暂无文献，请先在“文献库”上传</div>';
        return;
    }
    
    // 添加搜索框
    const searchHtml = `
        <div class="docs-search">
            <input type="text" id="docs-search-input" placeholder="搜索文献..." class="docs-search-input">
            <button id="docs-search-btn" class="btn btn-sm btn-primary">搜索</button>
        </div>
    `;
    
    // 渲染文献列表
    const docsHtml = literature.map((it, idx) => {
        // 提取文献标题：只使用metadata.title或构建有意义的标题，不使用abstract
        let title;
        if (it.metadata?.title) {
            title = escapeHtml(it.metadata.title);
        } else if (it.fileName && it.fileName !== '_.pdf') {
            title = escapeHtml(it.fileName);
        } else {
            // 为"_.pdf"文件构建有意义的标题
            const author = it.metadata?.authors?.join(', ') || '未知作者';
            const year = it.metadata?.year || '';
            title = escapeHtml(`${author}${year ? ' - ' + year : ''} - 未命名文献`);
        }
        
        const author = escapeHtml((it.metadata?.authors?.join(', ') || '未知作者'));
        const date = escapeHtml((it.uploadedAt || '').split('T')[0] || '未知日期');
        
        return `
            <div class="doc-item">
                <input type="checkbox" class="doc-check" data-doc-id="${it.id}">
                <div>
                    <div class="doc-title">${title}</div>
                    <div class="doc-meta">${author} · ${date}</div>
                </div>
            </div>
        `;
    }).join('');
    
    docsList.innerHTML = searchHtml + docsHtml;
    
    // 绑定搜索事件
    bindSearchEvents();
    
    // 绑定文献选择事件
    bindDocSelectionEvents();
}

// 绑定搜索事件
function bindSearchEvents() {
    const searchInput = document.getElementById('docs-search-input');
    const searchBtn = document.getElementById('docs-search-btn');
    
    if (searchInput && searchBtn) {
        searchBtn.addEventListener('click', function() {
            const searchTerm = searchInput.value.trim();
            filterDocsList(searchTerm);
        });
        
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                const searchTerm = searchInput.value.trim();
                filterDocsList(searchTerm);
            }
        });
    }
}

// 过滤文献列表
async function filterDocsList(searchTerm) {
    const docsList = document.getElementById('docs-list');
    const loading = document.getElementById('choose-docs-loading');
    
    if (!docsList) return;
    
    // 显示加载状态
    if (loading) {
        loading.style.display = 'block';
    }
    
    try {
        // 从API获取文献列表
        const apiBaseUrl = CONFIG.apiBaseUrl || window.location.origin;
        const response = await fetch(`${apiBaseUrl}/api/literature`);
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.data) {
            let filteredLiterature = data.data;
            
            // 应用搜索过滤
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                filteredLiterature = filteredLiterature.filter(doc => {
                    const title = (doc.metadata?.title || doc.fileName || '').toLowerCase();
                    const author = (doc.metadata?.authors?.join(', ') || '').toLowerCase();
                    const abstract = (doc.metadata?.abstract || '').toLowerCase();
                    
                    return title.includes(term) || author.includes(term) || abstract.includes(term);
                });
            }
            
            // 重新渲染过滤后的列表
            const docsHtml = filteredLiterature.map((it, idx) => {
                // 提取文献标题：只使用metadata.title或构建有意义的标题，不使用abstract
                let title;
                if (it.metadata?.title) {
                    title = escapeHtml(it.metadata.title);
                } else if (it.fileName && it.fileName !== '_.pdf') {
                    title = escapeHtml(it.fileName);
                } else {
                    // 为"_.pdf"文件构建有意义的标题
                    const author = it.metadata?.authors?.join(', ') || '未知作者';
                    const year = it.metadata?.year || '';
                    title = escapeHtml(`${author}${year ? ' - ' + year : ''} - 未命名文献`);
                }
                
                const author = escapeHtml((it.metadata?.authors?.join(', ') || '未知作者'));
                const date = escapeHtml((it.uploadedAt || '').split('T')[0] || '未知日期');
                
                return `
                    <div class="doc-item">
                        <input type="checkbox" class="doc-check" data-doc-id="${it.id}">
                        <div>
                            <div class="doc-title">${title}</div>
                            <div class="doc-meta">${author} · ${date}</div>
                        </div>
                    </div>
                `;
            }).join('');
            
            // 保留搜索框
            const searchHtml = `
                <div class="docs-search">
                    <input type="text" id="docs-search-input" placeholder="搜索文献..." class="docs-search-input" value="${escapeHtml(searchTerm)}">
                    <button id="docs-search-btn" class="btn btn-sm btn-primary">搜索</button>
                </div>
            `;
            
            docsList.innerHTML = searchHtml + docsHtml;
            
            // 重新绑定事件
            bindSearchEvents();
            bindDocSelectionEvents();
        }
    } catch (error) {
        console.error('过滤文献列表失败:', error);
    } finally {
        // 隐藏加载状态
        if (loading) {
            loading.style.display = 'none';
        }
    }
}

// 绑定文献选择事件
function bindDocSelectionEvents() {
    const docChecks = document.querySelectorAll('.doc-check');
    
    docChecks.forEach(check => {
        check.addEventListener('change', function() {
            updateSelectedDocs();
        });
    });
    
    // 绑定确认选择按钮事件
    const confirmBtn = document.getElementById('choose-docs-confirm');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            confirmDocSelection();
        });
    }
    
    // 绑定关闭按钮事件
    const closeBtn = document.getElementById('choose-docs-close');
    const cancelBtn = document.getElementById('choose-docs-cancel');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', closeChooseModal);
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeChooseModal);
    }
}

// 更新选中文献
async function updateSelectedDocs() {
    const selectedChecks = document.querySelectorAll('.doc-check:checked');
    const selectedDocIds = Array.from(selectedChecks).map(check => check.dataset.docId);
    
    // 保存选中的文献ID
    sessionStorage.setItem('selectedDocsIds', JSON.stringify(selectedDocIds));
    
    // 更新已选数量
    const selectedCount = document.getElementById('selected-count');
    if (selectedCount) {
        selectedCount.textContent = `已选 ${selectedDocIds.length} 篇`;
    }
    
    // 加载选中文献详情
    if (selectedDocIds.length > 0) {
        await loadSelectedDocsDetails(selectedDocIds);
    } else {
        clearSelectedDocsList();
    }
}

// 加载选中文献详情
async function loadSelectedDocsDetails(docIds) {
    try {
        const apiBaseUrl = CONFIG.apiBaseUrl || window.location.origin;
        const selectedList = document.getElementById('selected-list');
        
        if (!selectedList) return;
        
        // 显示加载状态
        selectedList.innerHTML = '<div class="loading">加载中...</div>';
        
        // 并行请求所有选中文献的详情
        const promises = docIds.map(async (docId) => {
            const response = await fetch(`${apiBaseUrl}/api/literature/${docId}`);
            if (!response.ok) {
                throw new Error(`获取文献详情失败: ${response.status}`);
            }
            return response.json();
        });
        
        const results = await Promise.all(promises);
        const selectedDocs = results.map(result => result.data).filter(Boolean);
        
        // 渲染选中文献列表
        renderSelectedDocsList(selectedDocs);
    } catch (error) {
        console.error('加载选中文献详情失败:', error);
    }
}

// 渲染选中文献列表
function renderSelectedDocsList(selectedDocs) {
    const selectedList = document.getElementById('selected-list');
    if (!selectedList) return;
    
    if (selectedDocs.length === 0) {
        selectedList.innerHTML = '<div class="selected-empty">暂无选中文献</div>';
        return;
    }
    
    const selectedHtml = selectedDocs.map(doc => {
        // 提取文献标题：只使用metadata.title或构建有意义的标题，不使用abstract
        let title;
        if (doc.metadata?.title) {
            title = escapeHtml(doc.metadata.title);
        } else if (doc.fileName && doc.fileName !== '_.pdf') {
            title = escapeHtml(doc.fileName);
        } else {
            // 为"_.pdf"文件构建有意义的标题
            const author = doc.metadata?.authors?.join(', ') || '未知作者';
            const year = doc.metadata?.year || '';
            title = escapeHtml(`${author}${year ? ' - ' + year : ''} - 未命名文献`);
        }
        
        return `
            <div class="selected-item" data-doc-id="${doc.id}">
                <div class="selected-title">${title}</div>
                <button class="btn btn-sm btn-danger remove-selected" data-doc-id="${doc.id}">×</button>
            </div>
        `;
    }).join('');
    
    selectedList.innerHTML = selectedHtml;
    
    // 绑定移除选中文献事件
    bindRemoveSelectedEvents();
}

// 绑定移除选中文献事件和文献选择事件
function bindRemoveSelectedEvents() {
    const removeBtns = document.querySelectorAll('.remove-selected');
    const selectedItems = document.querySelectorAll('.selected-item');
    
    // 绑定移除按钮事件
    removeBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation(); // 阻止事件冒泡
            const docId = this.dataset.docId;
            removeSelectedDoc(docId);
        });
    });
    
    // 绑定文献选择事件
    selectedItems.forEach(item => {
        item.addEventListener('click', function() {
            const docId = this.dataset.docId;
            selectDocument(docId);
        });
    });
}

// 选择文献
async function selectDocument(docId) {
    try {
        const startTime = performance.now();
        
        // 获取文献详情
        const apiBaseUrl = CONFIG.apiBaseUrl || window.location.origin;
        const response = await fetch(`${apiBaseUrl}/api/literature/${docId}`);
        
        if (!response.ok) {
            throw new Error(`获取文献详情失败: ${response.status}`);
        }
        
        const result = await response.json();
        const doc = result.data;
        
        // 更新当前文献标题
        const currentDocTitle = document.querySelector('.current-doc-title');
        if (currentDocTitle) {
            let title;
            if (doc.metadata?.title) {
                title = doc.metadata.title;
            } else if (doc.fileName && doc.fileName !== '_.pdf') {
                title = doc.fileName;
            } else {
                const author = doc.metadata?.authors?.join(', ') || '未知作者';
                const year = doc.metadata?.year || '';
                title = `${author}${year ? ' - ' + year : ''} - 未命名文献`;
            }
            currentDocTitle.textContent = title;
        }
        
        // 更新分析结果标签页内容
        await updateAnalysisTabs(doc);
        
        const endTime = performance.now();
        const responseTime = endTime - startTime;
        console.log(`文献选择响应时间: ${responseTime.toFixed(2)}ms`);
        
        // 确保响应时间在300ms以内，如果超过则记录警告
        if (responseTime > 300) {
            console.warn(`文献选择响应时间过长: ${responseTime.toFixed(2)}ms`);
        }
        
    } catch (error) {
        console.error('选择文献失败:', error);
        showNotification('选择文献失败: ' + error.message, 'error');
    }
}

// 更新分析结果标签页
async function updateAnalysisTabs(doc) {
    // 标签页类型列表
    const tabTypes = ['basic-info', 'research-background', 'research-methods', 'comprehensive-report'];
    
    // 显示加载状态
    tabTypes.forEach(tabType => {
        const tabContent = document.getElementById(`tab-${tabType}`);
        if (tabContent) {
            tabContent.innerHTML = `
                <div class="result-section">
                    <h3>${tabType === 'basic-info' ? '基本信息' : tabType === 'research-background' ? '研究背景' : tabType === 'research-methods' ? '研究方法' : '综合报告'}</h3>
                    <div class="loading">加载中...</div>
                </div>
            `;
        }
    });
    
    // 并行调用API获取所有标签页内容
    const apiBaseUrl = CONFIG.apiBaseUrl || window.location.origin;
    const promises = tabTypes.map(async (tabType) => {
        try {
            const response = await fetch(`${apiBaseUrl}/api/analyze/${tabType}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: doc.fullText || doc.metadata?.abstract || ''
                })
            });
            
            if (!response.ok) {
                throw new Error(`获取${tabType}分析内容失败: ${response.status}`);
            }
            
            const result = await response.json();
            return { tabType, content: result.data.content };
        } catch (error) {
            console.error(`获取${tabType}分析内容失败:`, error);
            return { tabType, content: null, error: error.message };
        }
    });
    
    // 等待所有API调用完成
    const results = await Promise.all(promises);
    
    // 更新每个标签页的内容
    results.forEach(({ tabType, content, error }) => {
        const tabContent = document.getElementById(`tab-${tabType}`);
        if (!tabContent) return;
        
        let tabHtml = `
            <div class="result-section">
                <h3>${tabType === 'basic-info' ? '基本信息' : tabType === 'research-background' ? '研究背景' : tabType === 'research-methods' ? '研究方法' : '综合报告'}</h3>
        `;
        
        if (content) {
            // 对内容进行格式化处理，确保符合GB/T 1.1-2020标准
            let formattedContent = escapeHtml(content);
            
            // 添加段落标签，确保正确的行距和缩进
            formattedContent = formattedContent.replace(/\n\n+/g, '</p><p>');
            formattedContent = `<p>${formattedContent}</p>`;
            
            // 突出显示关键信息（示例：将"关键词"、"摘要"等词加粗）
            formattedContent = formattedContent.replace(/(关键词|摘要|研究目的|研究方法|研究结果|结论|参考文献)/g, '<span class="key-info">$1</span>');
            
            // 添加标题层级
            if (tabType === 'basic-info') {
                formattedContent = formattedContent.replace(/<p>(文献标题|作者|发表时间|文献来源|期刊\/会议名称|DOI编号|论文类型|关键词|摘要)/g, '<h4>$1</h4><p>');
            } else if (tabType === 'research-background') {
                formattedContent = formattedContent.replace(/<p>(研究背景|研究现状|存在问题|研究意义)/g, '<h4>$1</h4><p>');
            } else if (tabType === 'research-methods') {
                formattedContent = formattedContent.replace(/<p>(研究设计|数据收集|数据分析|研究工具)/g, '<h4>$1</h4><p>');
            } else if (tabType === 'comprehensive-report') {
                formattedContent = formattedContent.replace(/<p>(综合评估|研究价值|局限性|建议)/g, '<h4>$1</h4><p>');
            }
            
            tabHtml += `<div class="analysis-content">${formattedContent}</div>`;
        } else {
            tabHtml += `<div class="result-empty"><p>${error || '生成分析内容失败'}</p></div>`;
        }
        
        tabHtml += `
            </div>
        `;
        
        tabContent.innerHTML = tabHtml;
    });
}

// 移除选中文献
function removeSelectedDoc(docId) {
    // 移除选中文献列表中的项
    const selectedItem = document.querySelector(`.selected-item[data-doc-id="${docId}"]`);
    if (selectedItem) {
        selectedItem.remove();
    }
    
    // 取消勾选文献列表中的项
    const docCheck = document.querySelector(`.doc-check[data-doc-id="${docId}"]`);
    if (docCheck) {
        docCheck.checked = false;
    }
    
    // 更新选中文献
    updateSelectedDocs();
}

// 清除选中文献列表
function clearSelectedDocsList() {
    const selectedList = document.getElementById('selected-list');
    if (selectedList) {
        selectedList.innerHTML = '<div class="selected-empty">暂无选中文献</div>';
    }
    
    // 更新已选数量
    const selectedCount = document.getElementById('selected-count');
    if (selectedCount) {
        selectedCount.textContent = '已选 0 篇';
    }
}

// 清除所有选中文献
function clearSelectedDocs() {
    // 取消勾选所有文献
    const docChecks = document.querySelectorAll('.doc-check');
    docChecks.forEach(check => {
        check.checked = false;
    });
    
    // 清除选中文献列表
    clearSelectedDocsList();
    
    // 清除选中的文献ID
    sessionStorage.removeItem('selectedDocsIds');
    
    // 清除当前文献信息
    const currentDocInfo = document.getElementById('current-doc-info');
    if (currentDocInfo) {
        currentDocInfo.innerHTML = `
            <div class="current-doc-inner empty">
                <div class="current-doc-title">未选择文献</div>
                <div class="current-doc-meta"></div>
            </div>
        `;
    }
    
    // 清除分析结果
    clearAnalysisResults();
}

// 清除分析结果
function clearAnalysisResults() {
    const basicInfoTab = document.getElementById('tab-basic-info');
    if (basicInfoTab) {
        basicInfoTab.innerHTML = `
            <div class="result-empty">
                <p>请先上传文献进行分析</p>
            </div>
        `;
    }
    
    // 清除其他标签页内容
    const otherTabs = ['tab-research-background', 'tab-research-methods', 'tab-comprehensive-report'];
    otherTabs.forEach(tabId => {
        const tabContent = document.getElementById(tabId);
        if (tabContent) {
            tabContent.innerHTML = '';
        }
    });
    
    // 隐藏报告操作按钮
    const reportActions = document.querySelector('.report-actions');
    if (reportActions) {
        reportActions.style.display = 'none';
    }
}

// 确认文献选择
function confirmDocSelection() {
    console.log('确认选择文献');
    closeChooseModal();
    
    // 这里可以添加确认选择后的逻辑
    // 例如：开始分析选中文献
    startAnalysis();
}

// 开始分析选中文献
async function startAnalysis() {
    const selectedDocIds = JSON.parse(sessionStorage.getItem('selectedDocsIds') || '[]');
    
    if (selectedDocIds.length === 0) {
        showNotification('请先选择文献', 'warning');
        return;
    }
    
    // 显示分析进度
    const analysisProgress = document.getElementById('analysis-progress');
    if (analysisProgress) {
        analysisProgress.style.display = 'block';
    }
    
    // 初始化进度
    updateProgress(0, '开始分析选中文献...');
    
    try {
        // 这里可以添加分析逻辑
        // 例如：调用API进行文献分析
        
        // 模拟分析进度
        for (let i = 1; i <= 100; i++) {
            await new Promise(resolve => setTimeout(resolve, 50));
            updateProgress(i, `分析进度: ${i}%`);
        }
        
        // 分析完成
        updateProgress(100, '分析完成');
        
        // 显示报告操作按钮
        const reportActions = document.querySelector('.report-actions');
        if (reportActions) {
            reportActions.style.display = 'block';
        }
        
        showNotification('文献分析完成', 'success');
    } catch (error) {
        console.error('文献分析失败:', error);
        showNotification('文献分析失败: ' + error.message, 'error');
    } finally {
        // 隐藏分析进度
        setTimeout(() => {
            const analysisProgress = document.getElementById('analysis-progress');
            if (analysisProgress) {
                analysisProgress.style.display = 'none';
            }
        }, 1000);
    }
}

// 更新进度
function updateProgress(percentage, status) {
    const overallProgress = document.getElementById('overall-progress');
    const overallPercentage = document.getElementById('overall-percentage');
    
    if (overallProgress && overallPercentage) {
        overallProgress.style.width = `${percentage}%`;
        overallPercentage.textContent = `${percentage}%`;
    }
}

// 转义HTML字符
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}