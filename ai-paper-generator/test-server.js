const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const fileUpload = require('express-fileupload');

const app = express();
const PORT = 3003;

// 中间件
app.use(express.json());
app.use(fileUpload());

// CORS配置
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// 文献存储路径
const LITERATURE_STORAGE_PATH = path.join(__dirname, 'storage', 'literature');
const LITERATURE_METADATA_PATH = path.join(LITERATURE_STORAGE_PATH, 'metadata.json');

// 确保文献存储目录存在
if (!fs.existsSync(LITERATURE_STORAGE_PATH)) {
    fs.mkdirSync(LITERATURE_STORAGE_PATH, { recursive: true });
}

// 确保元数据文件存在
if (!fs.existsSync(LITERATURE_METADATA_PATH)) {
    fs.writeFileSync(LITERATURE_METADATA_PATH, JSON.stringify([]));
}

// 获取文献元数据
function getLiteratureMetadata() {
    try {
        const metadata = fs.readFileSync(LITERATURE_METADATA_PATH, 'utf8');
        return JSON.parse(metadata);
    } catch (error) {
        console.error('读取文献元数据失败:', error);
        return [];
    }
}

// 保存文献元数据
function saveLiteratureMetadata(metadata) {
    try {
        fs.writeFileSync(LITERATURE_METADATA_PATH, JSON.stringify(metadata, null, 2));
        return true;
    } catch (error) {
        console.error('保存文献元数据失败:', error);
        return false;
    }
}

// 生成唯一ID
function generateUniqueId() {
    return Date.now() + '-' + crypto.randomBytes(8).toString('hex');
}

// 测试端点
app.get('/api/test', (req, res) => {
    res.json({ success: true, message: '测试端点工作正常' });
});

// 文献列表端点
app.get('/api/literature', (req, res) => {
    try {
        const metadata = getLiteratureMetadata();
        // 只返回必要的元数据，不包括完整文本
        const simplifiedMetadata = metadata.map(item => ({
            id: item.id,
            fileName: item.fileName,
            originalName: item.originalName,
            fileType: item.fileType,
            fileSize: item.fileSize,
            uploadedAt: item.uploadedAt,
            updatedAt: item.updatedAt,
            status: item.status,
            metadata: {
                authors: item.metadata?.authors || [],
                year: item.metadata?.year || '',
                abstract: item.metadata?.abstract || '',
                keywords: item.metadata?.keywords || []
            }
        }));
        res.json({ success: true, data: simplifiedMetadata });
    } catch (error) {
        console.error('获取文献列表失败:', error);
        res.status(500).json({ error: '获取文献列表失败', message: error.message });
    }
});

// 根路由
app.get('/', (req, res) => {
    res.json({ success: true, message: '测试服务器运行正常' });
});

// API根路由
app.get('/api', (req, res) => {
    res.json({ success: true, message: 'API根路由运行正常' });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`测试服务器运行在 http://localhost:${PORT}`);
    console.log(`- GET http://localhost:${PORT}/ - 根路由`);
    console.log(`- GET http://localhost:${PORT}/api - API根路由`);
    console.log(`- GET http://localhost:${PORT}/api/test - 测试端点`);
    console.log(`- GET http://localhost:${PORT}/api/literature - 获取文献列表`);
});