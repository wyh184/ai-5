const axios = require('axios');

async function deleteAllLiterature() {
    console.log('获取当前文献列表...');
    
    try {
        // 获取当前文献列表
        const response = await axios.get('http://localhost:3001/api/literature');
        const literatureList = response.data.data;
        
        console.log(`当前共有 ${literatureList.length} 篇文献`);
        
        if (literatureList.length === 0) {
            console.log('文献库为空，无需删除');
            return;
        }
        
        console.log('开始批量删除文献...');
        let deletedCount = 0;
        
        // 批量删除文献
        for (const literature of literatureList) {
            try {
                await axios.delete(`http://localhost:3001/api/literature/${literature.id}`);
                deletedCount++;
                console.log(`已删除文献: ${literature.id} - ${literature.fileName}`);
            } catch (error) {
                console.error(`删除文献失败: ${literature.id}`, error.message);
            }
        }
        
        console.log(`批量删除完成，共删除 ${deletedCount} 篇文献`);
        
        // 验证删除结果
        const updatedResponse = await axios.get('http://localhost:3001/api/literature');
        const updatedCount = updatedResponse.data.data.length;
        console.log(`删除后文献库中剩余 ${updatedCount} 篇文献`);
        
    } catch (error) {
        console.error('批量删除失败:', error.message);
    }
}

deleteAllLiterature();
