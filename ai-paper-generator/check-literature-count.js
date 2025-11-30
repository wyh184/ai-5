const axios = require('axios');

async function checkLiteratureCount() {
    try {
        const response = await axios.get('http://localhost:3001/api/literature');
        const literatureList = response.data.data;
        
        console.log(`当前文献库中共有 ${literatureList.length} 篇文献`);
        
        if (literatureList.length > 0) {
            console.log('文献列表:');
            literatureList.forEach(literature => {
                console.log(`- ${literature.id} - ${literature.fileName}`);
            });
        } else {
            console.log('文献库为空');
        }
    } catch (error) {
        console.error('检查文献库状态失败:', error.message);
    }
}

checkLiteratureCount();
