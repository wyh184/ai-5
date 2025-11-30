const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

// 测试文件路径
const testFilePath = path.join(__dirname, 'test.txt');

// 测试上传和删除功能
async function testUploadAndDelete() {
    console.log('开始测试上传和删除功能...');
    
    try {
        // 1. 上传文件
        console.log('1. 上传测试文件...');
        
        const form = new FormData();
        form.append('literatureFile', fs.createReadStream(testFilePath));
        
        const uploadResponse = await axios.post('http://localhost:3001/api/literature/upload', form, {
            headers: form.getHeaders(),
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });
        
        console.log('上传成功:', uploadResponse.data);
        
        if (!uploadResponse.data.success || !uploadResponse.data.data || uploadResponse.data.data.length === 0) {
            throw new Error('上传失败，返回数据格式不正确');
        }
        
        const uploadedFile = uploadResponse.data.data[0];
        const literatureId = uploadedFile.id;
        
        // 2. 验证文件已上传
        console.log('2. 验证文件已上传...');
        
        const listResponse = await axios.get('http://localhost:3001/api/literature');
        const literatureList = listResponse.data.data;
        
        const uploadedLiterature = literatureList.find(item => item.id === literatureId);
        if (!uploadedLiterature) {
            throw new Error('文件上传失败，未在文献列表中找到');
        }
        
        console.log('文件已成功上传到文献库:', uploadedLiterature);
        
        // 3. 删除文件
        console.log('3. 删除测试文件...');
        
        const deleteResponse = await axios.delete(`http://localhost:3001/api/literature/${literatureId}`);
        
        console.log('删除成功:', deleteResponse.data);
        
        // 4. 验证文件已删除
        console.log('4. 验证文件已删除...');
        
        const updatedListResponse = await axios.get('http://localhost:3001/api/literature');
        const updatedLiteratureList = updatedListResponse.data.data;
        
        const deletedLiterature = updatedLiteratureList.find(item => item.id === literatureId);
        if (deletedLiterature) {
            throw new Error('文件删除失败，仍在文献列表中');
        }
        
        console.log('文件已成功从文献库中删除');
        
        // 5. 验证后端文件系统中的文件已删除
        console.log('5. 验证后端文件系统中的文件已删除...');
        
        // 我们无法直接访问后端文件系统，但可以通过API验证
        // 尝试获取已删除文件的详情，应该返回404
        try {
            await axios.get(`http://localhost:3001/api/literature/${literatureId}`);
            throw new Error('文件删除失败，仍可通过API获取详情');
        } catch (error) {
            if (error.response && error.response.status === 404) {
                console.log('后端API返回404，文件已成功删除');
            } else {
                throw error;
            }
        }
        
        console.log('\n🎉 所有测试通过！上传和删除功能正常工作。');
        
    } catch (error) {
        console.error('❌ 测试失败:', error.message);
        if (error.response) {
            console.error('响应数据:', error.response.data);
        }
    }
}

// 运行测试
testUploadAndDelete();
