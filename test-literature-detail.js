// 测试文献详情功能
const CNKIService = require('./src/services/cnkiService');

async function testLiteratureDetail() {
  console.log('测试文献详情功能...');
  
  try {
    // 测试模拟数据
    const result = await CNKIService.getLiteratureDetail('CNKI_001');
    console.log('文献详情结果:', result);
    
    if (result.success) {
      console.log('✅ 文献详情功能正常');
      console.log('文献标题:', result.data.title);
      console.log('作者:', result.data.authors.join(', '));
      console.log('期刊:', result.data.journal);
    } else {
      console.log('❌ 文献详情功能异常:', result.message);
    }
  } catch (error) {
    console.log('❌ 文献详情功能出错:', error.message);
  }
}

testLiteratureDetail();