const fs = require('fs');
const path = 'd:\\虚拟c盘\\ai论文\\src\\services\\aiService.js';

try {
  const content = fs.readFileSync(path, 'utf8');
  const lines = content.split('\n');
  
  console.log('=== 第1945-1955行内容 ===');
  for (let i = 1944; i <= 1954; i++) {
    console.log(`第${i+1}行:`, JSON.stringify(lines[i] || ''));
  }
  
  console.log('\n=== 第1951行字符码点 ===');
  if (lines[1950]) {
    for (let i = 0; i < lines[1950].length; i++) {
      console.log(`字符${i}:`, lines[1950][i], '码点:', lines[1950].charCodeAt(i));
    }
  }
  
} catch (error) {
  console.error('错误:', error.message);
}