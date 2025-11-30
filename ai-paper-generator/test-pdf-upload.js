const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

// 测试文件路径
const testFiles = [
    {
        name: '大型体育赛事与传媒业联动发展的促进研究_高薇.pdf',
        path: 'd:/虚拟c盘/ai论文/大型体育赛事与传媒业联动发展的促进研究_高薇.pdf'
    },
    {
        name: '体育的数字化转向：电子竞技与传统体育协同发展的价值重构与争议回应_张义.pdf',
        path: 'd:/虚拟c盘/ai论文/体育的数字化转向：电子竞技与传统体育协同发展的价值重构与争议回应_张义.pdf'
    }
];

// 测试函数
async function testPDFUpload() {
    console.log('开始测试PDF文件上传和显示功能...');
    
    // 1. 清空现有文献库
    console.log('1. 清空现有文献库...');
    try {
        const listResponse = await axios.get('http://localhost:3001/api/literature');
        const literatureList = listResponse.data.data;
        
        for (const literature of literatureList) {
            await axios.delete(`http://localhost:3001/api/literature/${literature.id}`);
            console.log(`已删除文献: ${literature.id} - ${literature.fileName}`);
        }
        
        console.log('文献库清空完成');
    } catch (error) {
        console.error('清空文献库失败:', error.message);
    }
    
    // 2. 上传测试文件
    console.log('\n2. 上传测试文件...');
    
    const uploadedLiterature = [];
    
    for (const testFile of testFiles) {
        console.log(`上传测试文件: ${testFile.name}`);
        
        try {
            // 检查文件是否存在
            if (!fs.existsSync(testFile.path)) {
                console.error(`文件不存在: ${testFile.path}`);
                continue;
            }
            
            const form = new FormData();
            form.append('literatureFile', fs.createReadStream(testFile.path));
            
            const uploadResponse = await axios.post('http://localhost:3001/api/literature/upload', form, {
                headers: form.getHeaders(),
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            });
            
            console.log(`上传成功: ${testFile.name}`, uploadResponse.data);
            
            if (uploadResponse.data.success && uploadResponse.data.data && uploadResponse.data.data.length > 0) {
                const literatureId = uploadResponse.data.data[0].id;
                uploadedLiterature.push({
                    id: literatureId,
                    name: testFile.name
                });
            }
        } catch (error) {
            console.error(`上传失败: ${testFile.name}`, error.message);
            if (error.response) {
                console.error('响应数据:', error.response.data);
            }
        }
    }
    
    // 3. 验证上传结果
    console.log('\n3. 验证上传结果...');
    
    try {
        const listResponse = await axios.get('http://localhost:3001/api/literature');
        const literatureList = listResponse.data.data;
        
        console.log(`文献库中共有 ${literatureList.length} 篇文献`);
        
        for (const literature of literatureList) {
            console.log(`\n- 文献ID: ${literature.id}`);
            console.log(`  文件名: ${literature.fileName}`);
            console.log(`  原始文件名: ${literature.originalName}`);
            console.log(`  文件类型: ${literature.fileType}`);
            console.log(`  文件大小: ${literature.fileSize}`);
            console.log(`  上传时间: ${literature.uploadedAt}`);
            console.log(`  状态: ${literature.status}`);
            console.log(`  标题: ${literature.metadata.title}`);
            console.log(`  作者: ${literature.metadata.authors}`);
            console.log(`  年份: ${literature.metadata.year}`);
            console.log(`  关键词: ${literature.metadata.keywords}`);
            console.log(`  摘要: ${literature.metadata.abstract}`);
            
            // 验证元数据是否被正确提取
            if (literature.metadata.title && literature.metadata.title.length > 0) {
                console.log(`  ✅ 元数据提取成功`);
            } else {
                console.log(`  ❌ 元数据提取失败`);
            }
            
            // 验证标题是否被正确提取
            if (literature.metadata.title && literature.metadata.title.length > 0) {
                console.log(`  ✅ 标题提取成功`);
            } else {
                console.log(`  ❌ 标题提取失败`);
            }
        }
    } catch (error) {
        console.error('验证上传结果失败:', error.message);
    }
    
    // 4. 获取单篇文献详情
    console.log('\n4. 获取单篇文献详情...');
    
    for (const literature of uploadedLiterature) {
        console.log(`获取文献详情: ${literature.id} - ${literature.name}`);
        
        try {
            const detailResponse = await axios.get(`http://localhost:3001/api/literature/${literature.id}`);
            
            if (detailResponse.data.success && detailResponse.data.data) {
                const literatureDetail = detailResponse.data.data;
                
                console.log(`  标题: ${literatureDetail.metadata.title}`);
                console.log(`  内容长度: ${literatureDetail.fullText.length}`);
                
                // 验证内容是否被正确提取
                if (literatureDetail.fullText && literatureDetail.fullText.length > 0) {
                    console.log(`  ✅ 内容提取成功`);
                } else {
                    console.log(`  ❌ 内容提取失败`);
                }
            } else {
                console.error(`获取文献详情失败: ${literature.id}`);
            }
        } catch (error) {
            console.error(`获取文献详情失败: ${literature.id}`, error.message);
        }
    }
    
    // 5. 测试检索功能
    console.log('\n5. 测试检索功能...');
    
    try {
        // 测试搜索关键词
        const searchKeywords = ['体育', '赛事', '传媒'];
        
        for (const keyword of searchKeywords) {
            console.log(`搜索关键词: ${keyword}`);
            
            const searchResponse = await axios.get(`http://localhost:3001/api/literature?search=${keyword}`);
            
            if (searchResponse.data.success) {
                console.log(`  搜索结果数量: ${searchResponse.data.data.length}`);
            } else {
                console.error(`搜索失败: ${keyword}`);
            }
        }
    } catch (error) {
        console.error('测试检索功能失败:', error.message);
    }
    
    console.log('\n测试完成！');
}

// 运行测试
testPDFUpload();
