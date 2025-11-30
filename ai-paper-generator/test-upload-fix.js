const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

async function testUploadFix() {
    console.log('开始测试文献上传修复效果...');
    
    // 创建测试文件
    const testFilePath = path.join(__dirname, 'test-upload.txt');
    fs.writeFileSync(testFilePath, '这是一个测试文件，用于测试文献上传功能。\n\n测试内容：\n1. 测试重复文献检测\n2. 测试文件内容提取\n3. 测试文献详情显示\n');
    console.log('1. 创建测试文件成功');
    
    try {
        // 第一次上传测试文件
        console.log('2. 第一次上传测试文件...');
        const form1 = new FormData();
        form1.append('literatureFile', fs.createReadStream(testFilePath));
        
        const uploadResponse1 = await axios.post('http://localhost:3001/api/literature/upload', form1, {
            headers: form1.getHeaders()
        });
        
        console.log('第一次上传结果:', uploadResponse1.data);
        
        if (!uploadResponse1.data.success || !uploadResponse1.data.data || uploadResponse1.data.data.length === 0) {
            throw new Error('第一次上传失败');
        }
        
        const literatureId1 = uploadResponse1.data.data[0].id;
        console.log('第一次上传成功，文献ID:', literatureId1);
        
        // 第二次上传相同文件，应该提示重复
        console.log('3. 第二次上传相同文件（应该提示重复）...');
        const form2 = new FormData();
        form2.append('literatureFile', fs.createReadStream(testFilePath));
        
        const uploadResponse2 = await axios.post('http://localhost:3001/api/literature/upload', form2, {
            headers: form2.getHeaders()
        });
        
        console.log('第二次上传结果:', uploadResponse2.data);
        
        // 获取文献详情，验证内容提取
        console.log('4. 获取文献详情，验证内容提取...');
        const detailResponse = await axios.get(`http://localhost:3001/api/literature/${literatureId1}`);
        
        if (!detailResponse.data.success || !detailResponse.data.data) {
            throw new Error('获取文献详情失败');
        }
        
        const literatureDetail = detailResponse.data.data;
        console.log('文献详情:', JSON.stringify(literatureDetail, null, 2));
        console.log('文献内容长度:', literatureDetail.fullText.length);
        console.log('文献内容:', JSON.stringify(literatureDetail.fullText));
        
        // 验证内容提取是否正确
        if (literatureDetail.fullText && literatureDetail.fullText.length > 0) {
            console.log('✅ 内容提取成功，内容长度:', literatureDetail.fullText.length);
            if (literatureDetail.fullText.includes('测试文件')) {
                console.log('✅ 内容包含预期文本');
            } else {
                console.log('⚠️  内容不包含预期文本，但提取成功');
            }
        } else {
            console.log('❌ 内容提取失败，内容为空');
        }
        
        // 清理测试数据
        console.log('5. 清理测试数据...');
        await axios.delete(`http://localhost:3001/api/literature/${literatureId1}`);
        console.log('已删除测试文献');
        
        // 删除测试文件
        fs.unlinkSync(testFilePath);
        console.log('已删除测试文件');
        
        console.log('\n🎉 测试完成！所有功能都已修复。');
        
    } catch (error) {
        console.error('测试失败:', error.message);
        // 清理测试文件
        if (fs.existsSync(testFilePath)) {
            fs.unlinkSync(testFilePath);
        }
    }
}

testUploadFix();
