const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

// 测试文件路径
const testFiles = [
    // 测试TXT文件
    {
        name: 'test-utf8.txt',
        content: '这是一个UTF-8编码的测试文件\n\n摘要：这是测试文件的摘要内容，用于测试摘要提取功能。\n\n关键词：测试，摘要，提取\n\n正文内容...',
        encoding: 'utf8'
    },
    {
        name: 'test-complex.txt',
        content: '\n\n\n\n\n\n这是一个复杂格式的测试文件\n\n\n\n摘要：\n这是测试文件的摘要内容，\n用于测试摘要提取功能。\n\n关键词：\n测试，摘要，提取\n\n正文内容...',
        encoding: 'utf8'
    },
    {
        name: 'test-no-markers.txt',
        content: '这是一个没有摘要和关键词标记的测试文件\n\n这是文件的第一部分内容，用于测试摘要提取功能。\n\n这是文件的第二部分内容，用于测试关键词提取功能。\n\n这是文件的第三部分内容，用于测试内容解析功能。\n\n这是文件的第四部分内容，用于测试内容显示功能。\n\n这是文件的第五部分内容，用于测试各种功能。',
        encoding: 'utf8'
    }
];

// 创建测试文件
async function createTestFiles() {
    console.log('创建测试文件...');
    
    for (const testFile of testFiles) {
        const filePath = path.join(__dirname, testFile.name);
        fs.writeFileSync(filePath, testFile.content, testFile.encoding);
        console.log(`创建测试文件成功: ${testFile.name}`);
    }
}

// 上传测试文件
async function uploadTestFiles() {
    console.log('\n开始上传测试文件...');
    
    const results = [];
    
    for (const testFile of testFiles) {
        console.log(`上传测试文件: ${testFile.name}`);
        
        const filePath = path.join(__dirname, testFile.name);
        const form = new FormData();
        form.append('literatureFile', fs.createReadStream(filePath));
        
        try {
            const response = await axios.post('http://localhost:3001/api/literature/upload', form, {
                headers: form.getHeaders()
            });
            
            console.log(`上传成功: ${testFile.name}`, response.data);
            results.push({
                fileName: testFile.name,
                success: true,
                data: response.data
            });
        } catch (error) {
            console.error(`上传失败: ${testFile.name}`, error.message);
            results.push({
                fileName: testFile.name,
                success: false,
                error: error.message
            });
        }
    }
    
    return results;
}

// 验证上传结果
async function verifyUploadResults(uploadResults) {
    console.log('\n验证上传结果...');
    
    for (const result of uploadResults) {
        if (result.success) {
            const literatureId = result.data.data[0].id;
            console.log(`验证文献: ${result.fileName}，ID: ${literatureId}`);
            
            try {
                const detailResponse = await axios.get(`http://localhost:3001/api/literature/${literatureId}`);
                
                if (detailResponse.data.success && detailResponse.data.data) {
                    const literatureDetail = detailResponse.data.data;
                    
                    console.log(`文献详情获取成功: ${result.fileName}`);
                    console.log(`标题: ${literatureDetail.metadata.title}`);
                    console.log(`摘要: ${literatureDetail.metadata.abstract}`);
                    console.log(`关键词: ${literatureDetail.metadata.keywords}`);
                    console.log(`内容长度: ${literatureDetail.fullText.length}`);
                    
                    // 验证内容解析是否正确
                    if (literatureDetail.fullText && literatureDetail.fullText.length > 0) {
                        console.log(`✅ 内容解析成功: ${result.fileName}`);
                    } else {
                        console.log(`❌ 内容解析失败: ${result.fileName}`);
                    }
                    
                    // 验证摘要提取是否正确
                    if (literatureDetail.metadata.abstract && literatureDetail.metadata.abstract.includes('摘要')) {
                        console.log(`✅ 摘要提取成功: ${result.fileName}`);
                    } else {
                        console.log(`⚠️  摘要提取可能存在问题: ${result.fileName}`);
                    }
                } else {
                    console.error(`获取文献详情失败: ${result.fileName}`);
                }
            } catch (error) {
                console.error(`验证文献失败: ${result.fileName}`, error.message);
            }
        }
    }
}

// 清理测试文件
async function cleanupTestFiles() {
    console.log('\n清理测试文件...');
    
    // 删除本地测试文件
    for (const testFile of testFiles) {
        const filePath = path.join(__dirname, testFile.name);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`删除本地测试文件: ${testFile.name}`);
        }
    }
    
    // 删除服务器上的测试文件
    try {
        const listResponse = await axios.get('http://localhost:3001/api/literature');
        const literatureList = listResponse.data.data;
        
        for (const literature of literatureList) {
            if (testFiles.some(file => literature.originalName === file.name)) {
                await axios.delete(`http://localhost:3001/api/literature/${literature.id}`);
                console.log(`删除服务器测试文件: ${literature.originalName}`);
            }
        }
    } catch (error) {
        console.error('清理服务器测试文件失败:', error.message);
    }
}

// 主测试函数
async function runTests() {
    console.log('开始测试文献内容解析功能...');
    
    try {
        // 创建测试文件
        await createTestFiles();
        
        // 上传测试文件
        const uploadResults = await uploadTestFiles();
        
        // 验证上传结果
        await verifyUploadResults(uploadResults);
        
        // 清理测试文件
        await cleanupTestFiles();
        
        console.log('\n🎉 所有测试完成！');
    } catch (error) {
        console.error('测试失败:', error.message);
        
        // 清理测试文件
        await cleanupTestFiles();
    }
}

// 运行测试
runTests();
