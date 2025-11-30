// 文献库相关JavaScript代码

// 全局配置
const CONFIG = {
    apiBaseUrl: 'http://localhost:3001', // 后端API基础URL
    maxTokens: 4096,
    temperature: 0.7
};

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    console.log('文献库页面加载完成');
    
    // 绑定文献库事件
    bindLiteratureEvents();
});

// 绑定文献库事件
function bindLiteratureEvents() {
    console.log('绑定文献库事件...');
    
    // 获取DOM元素
    const uploadBtn = document.getElementById('upload-literature');
    const refreshBtn = document.getElementById('refresh-literature');
    const searchBtn = document.getElementById('search-literature');
    const searchInput = document.getElementById('literature-search-input');
    const uploadModal = document.getElementById('upload-modal');
    const closeUploadModal = document.getElementById('close-upload-modal');
    const selectFileBtn = document.getElementById('select-file-btn');
    const uploadedFilesPreview = document.getElementById('uploaded-files-preview');
    
    // 只在文献库页面执行，检查关键元素是否存在
    if (!uploadBtn) {
        console.log('文献库关键元素未找到，跳过绑定事件');
        return;
    }
    
    // 创建隐藏的文件输入元素
    let fileInput = document.getElementById('hidden-file-input');
    if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.id = 'hidden-file-input';
        fileInput.accept = '.pdf,.docx,.txt,.tex';
        fileInput.multiple = true;
        fileInput.style.display = 'none';
        document.body.appendChild(fileInput);
    }
    
    // 上传文献按钮事件
    uploadBtn.addEventListener('click', function() {
        console.log('点击了上传文献按钮');
        if (uploadModal) {
            uploadModal.style.display = 'block';
        } else {
            console.error('uploadModal元素未找到');
        }
    });
    
    // 关闭上传模态框
    if (closeUploadModal) {
        closeUploadModal.addEventListener('click', function() {
            if (uploadModal) {
                uploadModal.style.display = 'none';
                // 清空已选文件预览
                if (uploadedFilesPreview) {
                    uploadedFilesPreview.innerHTML = '';
                }
            }
        });
    }
    
    // 点击模态框外部关闭
    if (uploadModal) {
        uploadModal.addEventListener('click', function(e) {
            if (e.target === uploadModal) {
                uploadModal.style.display = 'none';
                // 清空已选文件预览
                if (uploadedFilesPreview) {
                    uploadedFilesPreview.innerHTML = '';
                }
            }
        });
    }
    
    // 选择文件按钮事件
    if (selectFileBtn) {
        selectFileBtn.addEventListener('click', function() {
            console.log('点击了选择文件按钮');
            fileInput.click();
        });
    }
    
    // 获取上传区域的h4元素
    const uploadAreaH4 = document.querySelector('.upload-area h4');
    
    // 文件选择事件
    fileInput.addEventListener('change', async function(e) {
        const files = e.target.files;
        if (files && files.length > 0 && uploadedFilesPreview) {
            console.log('选择了文件:', files);
            
            // 检查是否有重名文件（从后端API获取最新数据）
            let duplicateFiles = [];
            try {
                const response = await fetch(CONFIG.apiBaseUrl + '/api/literature');
                const data = await response.json();
                if (data.success && data.data) {
                    const existingLiterature = data.data;
                    duplicateFiles = Array.from(files).filter(file => 
                        existingLiterature.some(doc => doc.originalName === file.name)
                    );
                }
            } catch (error) {
                console.error('检查重名文件失败:', error);
                // 检查失败时，默认允许上传
                duplicateFiles = [];
            }
            
            // 如果有重名文件，显示确认对话框
            if (duplicateFiles.length > 0) {
                const duplicateNames = duplicateFiles.map(file => file.name).join(', ');
                const confirmReplace = confirm(`以下文件已存在于文献库中：\n${duplicateNames}\n\n是否替换这些文件？`);
                
                if (!confirmReplace) {
                    // 用户选择不替换，重置文件输入
                    fileInput.value = '';
                    return;
                }
            }
            
            // 更新上传区域的h4元素，显示已选择的文件名
            if (uploadAreaH4) {
                if (files.length === 1) {
                    uploadAreaH4.textContent = `已选择文件：${files[0].name}`;
                } else {
                    uploadAreaH4.textContent = `已选择 ${files.length} 个文件`;
                }
            }
            
            // 显示已选文件预览
            uploadedFilesPreview.innerHTML = Array.from(files).map(file => {
                return `<div class="uploaded-file-item">
                    <div class="file-info">
                        <div class="file-name">${file.name}</div>
                        <div class="file-size">${(file.size / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    <button class="btn btn-sm btn-remove-file" data-file-name="${file.name}">×</button>
                </div>`;
            }).join('');
            
            // 添加移除文件按钮事件
            const removeFileBtns = uploadedFilesPreview.querySelectorAll('.btn-remove-file');
            removeFileBtns.forEach(btn => {
                btn.addEventListener('click', function() {
                    this.closest('.uploaded-file-item').remove();
                    
                    // 更新文件输入值，移除已删除的文件
                    const remainingFiles = Array.from(uploadedFilesPreview.querySelectorAll('.file-name')).map(el => el.textContent);
                    const newFileList = Array.from(files).filter(file => remainingFiles.includes(file.name));
                    
                    // 更新h4元素内容
                    if (uploadAreaH4) {
                        if (newFileList.length === 1) {
                            uploadAreaH4.textContent = `已选择文件：${newFileList[0].name}`;
                        } else if (newFileList.length > 1) {
                            uploadAreaH4.textContent = `已选择 ${newFileList.length} 个文件`;
                        } else {
                            uploadAreaH4.textContent = '拖拽文件到此处或点击选择文件';
                        }
                    }
                });
            });
            
            // 显示确认上传按钮
            const confirmUploadBtn = document.getElementById('confirm-upload-btn');
            if (confirmUploadBtn) {
                confirmUploadBtn.style.display = 'inline-block';
            }
        }
    });
    
    // 刷新按钮事件
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function() {
            console.log('点击了刷新按钮');
            loadLiteratureList();
        });
    }
    
    // 搜索按钮事件
    if (searchBtn) {
        searchBtn.addEventListener('click', function() {
            console.log('点击了搜索按钮');
            searchLiterature();
        });
    }
    
    // 搜索输入框回车事件
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                console.log('搜索输入框回车');
                searchLiterature();
            }
        });
    }
    
    // 取消上传按钮事件
    const cancelUploadBtn = document.getElementById('cancel-upload-btn');
    if (cancelUploadBtn) {
        cancelUploadBtn.addEventListener('click', function() {
            console.log('点击了取消上传按钮');
            if (uploadModal) {
                uploadModal.style.display = 'none';
                // 清空已选文件预览
                if (uploadedFilesPreview) {
                    uploadedFilesPreview.innerHTML = '';
                }
                // 重置文件输入
                fileInput.value = '';
                // 隐藏确认上传按钮
                const confirmUploadBtn = document.getElementById('confirm-upload-btn');
                if (confirmUploadBtn) {
                    confirmUploadBtn.style.display = 'none';
                }
                // 恢复h4元素内容
                if (uploadAreaH4) {
                    uploadAreaH4.textContent = '拖拽文件到此处或点击选择文件';
                }
            }
        });
    }
    
    // 关闭上传模态框时恢复h4元素内容
    if (closeUploadModal) {
        // 移除现有的事件监听器，避免重复绑定
        const originalCloseHandler = closeUploadModal.onclick;
        closeUploadModal.onclick = function() {
            // 调用原始的关闭处理函数
            if (originalCloseHandler) {
                originalCloseHandler.call(this);
            }
            // 恢复h4元素内容
            if (uploadAreaH4) {
                uploadAreaH4.textContent = '拖拽文件到此处或点击选择文件';
            }
        };
    }
    
    // 确认上传按钮事件
    const confirmUploadBtn = document.getElementById('confirm-upload-btn');
    if (confirmUploadBtn) {
        confirmUploadBtn.addEventListener('click', function() {
            console.log('点击了确认上传按钮');
            // 获取已选文件
            const files = fileInput.files;
            if (files && files.length > 0) {
                uploadFiles(files);
            }
        });
    }
    
    // 初始化加载文献列表
    loadLiteratureList();
}

// 加载文献列表
function loadLiteratureList() {
    console.log('从后端API加载文献列表...');
    
    const literatureList = document.querySelector('.literature-list');
    if (!literatureList) return;
    
    // 显示加载状态
    literatureList.innerHTML = `
        <div class="literature-loading">
            <div class="spinner"></div>
            <p>正在加载文献列表...</p>
        </div>
    `;
    
    // 从后端API获取文献数据
    const apiUrl = CONFIG.apiBaseUrl + '/api/literature';
    fetch(apiUrl, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data) {
            const literature = data.data;
            
            if (literature.length === 0) {
                literatureList.innerHTML = `
                    <div class="literature-empty">
                        <p>暂无更多文献</p>
                        <p>点击"上传文献"按钮添加新文献</p>
                    </div>
                `;
                return;
            }
            
            // 渲染文献列表
            literatureList.innerHTML = literature.map(doc => {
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
                
                const author = escapeHtml((doc.metadata?.authors?.join(', ') || '未知作者'));
                const date = escapeHtml((doc.uploadedAt || '').split('T')[0] || '未知日期');
                const category = escapeHtml(doc.category || '未分类');
                // 改进的摘要显示逻辑，确保摘要内容能够正确显示
                let abstract = doc.metadata?.abstract || '暂无摘要';
                
                // 清理摘要内容，移除多余的空白字符和换行符
                if (abstract) {
                    abstract = abstract
                        .replace(/\s+/g, ' ') // 替换多个空白字符为单个空格
                        .replace(/\n+/g, '\n') // 替换多个换行符为单个换行符
                        .trim(); // 移除首尾空白
                }
                
                // 转义HTML字符，确保安全显示
                abstract = escapeHtml(abstract);
                
                return `
                    <div class="literature-item">
                        <div class="item-header">
                            <h4>${title}</h4>
                            <div class="item-actions">
                                <button class="btn btn-sm btn-primary" data-doc-id="${doc.id}">查看</button>
                                <button class="btn btn-sm btn-danger" data-doc-id="${doc.id}">删除</button>
                            </div>
                        </div>
                        <div class="item-meta">
                            <span class="author">${author}</span>
                            <span class="date">${date}</span>
                            <span class="category">${category}</span>
                        </div>
                        <div class="item-abstract">
                            <p>${abstract}</p>
                        </div>
                    </div>
                `;
            }).join('');
            
            // 移除旧的事件监听器，避免重复绑定
            literatureList.replaceWith(literatureList.cloneNode(true));
            const newLiteratureList = document.querySelector('.literature-list');
            
            // 添加文献操作按钮事件监听器 - 使用事件委托避免多次绑定
            newLiteratureList.addEventListener('click', function(e) {
                if (e.target && e.target.hasAttribute('data-doc-id')) {
                    e.stopPropagation();
                    const docId = e.target.getAttribute('data-doc-id');
                    
                    if (e.target.classList.contains('btn-danger')) {
                        // 删除按钮点击事件
                        console.log('点击了删除按钮，docId:', docId);
                        deleteLiterature(docId);
                    } else if (e.target.classList.contains('btn-primary')) {
                        // 查看按钮点击事件
                        console.log('点击了查看按钮，docId:', docId);
                        viewLiterature(docId);
                    }
                }
            });
        } else {
            console.error('加载文献列表失败:', data.error || '未知错误');
            literatureList.innerHTML = `
                <div class="literature-error">
                    <p>加载文献列表失败</p>
                    <p>请稍后重试或联系管理员</p>
                </div>
            `;
        }
    })
    .catch(error => {
        console.error('加载文献列表请求失败:', error);
        literatureList.innerHTML = `
            <div class="literature-error">
                <p>加载文献列表失败</p>
                <p>请检查网络连接或稍后重试</p>
            </div>
        `;
    });
}

// 查看文献
function viewLiterature(docId) {
    console.log('查看文献:', docId);
    
    // 从后端API获取文献详情
    const apiUrl = CONFIG.apiBaseUrl + `/api/literature/${docId}`;
    fetch(apiUrl, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data) {
            const doc = data.data;
            
            // 提取文献标题：只使用metadata.title或构建有意义的标题，不使用abstract
            let literatureTitle;
            if (doc.metadata?.title) {
                literatureTitle = escapeHtml(doc.metadata.title);
            } else if (doc.fileName && doc.fileName !== '_.pdf') {
                literatureTitle = escapeHtml(doc.fileName);
            } else {
                // 为"_.pdf"文件构建有意义的标题
                const author = doc.metadata?.authors?.join(', ') || '未知作者';
                const year = doc.metadata?.year || '';
                literatureTitle = escapeHtml(`${author}${year ? ' - ' + year : ''} - 未命名文献`);
            }
            
            // 创建查看模态框
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-backdrop"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>文献详情</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="literature-detail">
                            <h4>${literatureTitle}</h4>
                            <div class="detail-meta">
                                <p><strong>作者：</strong>${escapeHtml((doc.metadata?.authors?.join(', ') || '未知作者'))}</p>
                                ${doc.metadata?.year ? `<p><strong>发表年份：</strong>${escapeHtml(doc.metadata.year)}</p>` : ''}
                                ${doc.metadata?.keywords?.length > 0 ? `<p><strong>关键词：</strong>${escapeHtml(doc.metadata.keywords.join(', '))}</p>` : ''}
                            </div>
                            <div class="detail-abstract">
                                <h5>摘要</h5>
                                <p id="abstract-content">${escapeHtml(doc.metadata?.abstract || '正在生成摘要...')}</p>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-primary" id="close-view-modal">关闭</button>
                    </div>
                </div>
            `;
            
            // 添加到页面
            document.body.appendChild(modal);
            
            // 显示模态框
            modal.style.display = 'block';
            
            // 处理摘要生成逻辑
            const abstractContent = modal.querySelector('#abstract-content');
            if (!doc.metadata?.abstract && doc.fullText) {
                // 如果没有摘要但有全文内容，调用DeepSeek模型生成摘要
                generateAbstract(doc.id, doc.fullText, abstractContent);
            }
            
            // 添加关闭事件
            const closeBtns = modal.querySelectorAll('.modal-close, #close-view-modal');
            closeBtns.forEach(btn => {
                btn.addEventListener('click', function() {
                    modal.remove();
                });
            });
            
            // 点击模态框外部关闭
            modal.addEventListener('click', function(e) {
                if (e.target === modal) {
                    modal.remove();
                }
            });
        } else {
            console.error('获取文献详情失败:', data.error || '未知错误');
            showNotification('获取文献详情失败', 'error');
        }
    })
    .catch(error => {
        console.error('获取文献详情请求失败:', error);
        showNotification('获取文献详情失败，请检查网络连接', 'error');
    });
}

// 生成摘要 - 用于已有DOM元素的情况
function generateAbstract(docId, fullText, abstractElement) {
    console.log('生成摘要:', docId);
    
    // 调用DeepSeek API生成摘要
    const apiUrl = CONFIG.apiBaseUrl + '/api/auto-abstract';
    
    fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            fullText: fullText
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data && data.data.abstract) {
            // 更新摘要内容
            abstractElement.textContent = data.data.abstract;
        } else {
            console.error('生成摘要失败:', data.error || '未知错误');
            abstractElement.textContent = '生成摘要失败，请稍后重试。';
        }
    })
    .catch(error => {
        console.error('生成摘要请求失败:', error);
        abstractElement.textContent = '生成摘要请求失败，请稍后重试。';
    });
}

// 生成摘要 - 用于新上传文献的情况，无需DOM元素
function generateAbstractForNewDoc(docId, fullText) {
    console.log('为新上传文献生成摘要:', docId);
    
    // 调用DeepSeek API生成摘要
    const apiUrl = CONFIG.apiBaseUrl + '/api/auto-abstract';
    
    fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            fullText: fullText
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data && data.data.abstract) {
            console.log('摘要生成成功');
            // 刷新文献列表，确保显示最新的摘要
            loadLiteratureList();
        } else {
            console.error('生成摘要失败:', data.error || '未知错误');
        }
    })
    .catch(error => {
        console.error('生成摘要请求失败:', error);
    });
}

// 删除文献
function deleteLiterature(docId) {
    console.log('开始删除文献:', docId, '类型:', typeof docId);
    
    // 调用后端API删除文献
    const apiUrl = CONFIG.apiBaseUrl + `/api/literature/${docId}`;
    fetch(apiUrl, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            console.log('文献删除成功');
            // 刷新文献列表
            loadLiteratureList();
        } else {
            console.error('删除文献失败:', data.error || '未知错误');
            showNotification('删除文献失败: ' + (data.message || '未知错误'), 'error');
        }
    })
    .catch(error => {
        console.error('删除文献请求失败:', error);
        showNotification('删除文献请求失败，请检查网络连接', 'error');
    });
}

// 搜索文献
function searchLiterature() {
    console.log('搜索文献...');
    
    const searchInput = document.getElementById('literature-search-input');
    const categorySelect = document.getElementById('literature-category');
    const yearSelect = document.getElementById('literature-year');
    
    if (!searchInput || !categorySelect || !yearSelect) return;
    
    const searchTerm = searchInput.value.toLowerCase();
    const category = categorySelect.value;
    const year = yearSelect.value;
    
    console.log('搜索条件:', searchTerm, category, year);
    
    // 这里可以添加搜索逻辑
    // 目前只是重新加载列表
    loadLiteratureList();
}

// 上传文件
function uploadFiles(files) {
    console.log('开始上传文件:', files);
    
    // 显示加载状态
    const uploadModal = document.getElementById('upload-modal');
    const loading = document.createElement('div');
    loading.className = 'loading';
    loading.innerHTML = '<div class="spinner"></div> 正在上传...';
    uploadModal.appendChild(loading);
    
    // 创建FormData对象
    const formData = new FormData();
    
    // 添加所有文件到FormData
    Array.from(files).forEach(file => {
        formData.append('literatureFile', file);
    });
    
    // 调用后端API上传文件
    const apiUrl = CONFIG.apiBaseUrl + '/api/literature/upload';
    fetch(apiUrl, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        // 隐藏加载状态
        loading.remove();
        
        if (data.success) {
            console.log('文件上传成功:', data);
            
            // 关闭上传模态框
            uploadModal.style.display = 'none';
            
            // 重置文件输入
            const fileInput = document.getElementById('hidden-file-input');
            if (fileInput) {
                fileInput.value = '';
            }
            
            // 隐藏确认上传按钮
            const confirmUploadBtn = document.getElementById('confirm-upload-btn');
            if (confirmUploadBtn) {
                confirmUploadBtn.style.display = 'none';
            }
            
            // 清空已选文件预览
            const uploadedFilesPreview = document.getElementById('uploaded-files-preview');
            if (uploadedFilesPreview) {
                uploadedFilesPreview.innerHTML = '';
            }
            
            // 刷新文献列表
            loadLiteratureList();
        } else {
            console.error('文件上传失败:', data);
            showNotification('文件上传失败: ' + (data.message || '未知错误'), 'error');
        }
    })
    .catch(error => {
        // 隐藏加载状态
        loading.remove();
        
        console.error('文件上传请求失败:', error);
        showNotification('文件上传请求失败，请检查网络连接', 'error');
    });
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

// 转义HTML字符
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}