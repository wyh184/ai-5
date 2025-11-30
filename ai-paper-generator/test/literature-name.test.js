// 文献名称生成功能测试

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 测试数据
const testData = [
    {
        name: '测试1：有标题的文献',
        metadata: {
            title: '基于深度学习的图像识别研究',
            authors: ['张三', '李四'],
            year: '2023'
        },
        expected: '基于深度学习的图像识别研究'
    },
    {
        name: '测试2：没有标题但有作者的文献',
        metadata: {
            title: '',
            authors: ['王五', '赵六'],
            year: '2022'
        },
        expected: '王五, 赵六 - 2022 - 未命名文献'
    },
    {
        name: '测试3：没有标题和作者的文献',
        metadata: {
            title: '',
            authors: [],
            year: ''
        },
        expected: '测试文献'
    },
    {
        name: '测试4：只有一个作者的文献',
        metadata: {
            title: '',
            authors: ['孙七'],
            year: '2021'
        },
        expected: '孙七 - 2021 - 未命名文献'
    },
    {
        name: '测试5：没有年份的文献',
        metadata: {
            title: '',
            authors: ['周八', '吴九'],
            year: ''
        },
        expected: '周八, 吴九 - 未命名文献'
    }
];

// 模拟文献名称生成函数
function generateLiteratureName(fileName, extractedMetadata) {
    let literatureName = fileName.replace(/\.[^/.]+$/, ""); // 默认使用文件名（不含扩展名）
    
    try {
        // 根据提取的元数据生成规范名称
        if (extractedMetadata.title) {
            // 如果有标题，使用标题作为文献名称
            literatureName = extractedMetadata.title;
        } else if (extractedMetadata.authors && extractedMetadata.authors.length > 0) {
            // 如果有作者，使用作者+年份+未命名文献格式
            const authors = extractedMetadata.authors.join(', ');
            const year = extractedMetadata.year || '';
            literatureName = `${authors}${year ? ' - ' + year : ''} - 未命名文献`;
        }
    } catch (e) {
        console.error('生成文献名称失败:', e);
        // 名称生成失败时，使用默认名称
        literatureName = fileName.replace(/\.[^/.]+$/, "");
    }
    
    return literatureName;
}

// 运行测试
function runTests() {
    console.log('开始运行文献名称生成功能测试...');
    
    let passed = 0;
    let failed = 0;
    
    testData.forEach(test => {
        try {
            const result = generateLiteratureName('测试文献.pdf', test.metadata);
            
            if (result === test.expected) {
                console.log(`✅ ${test.name}: 通过`);
                passed++;
            } else {
                console.log(`❌ ${test.name}: 失败`);
                console.log(`   预期: ${test.expected}`);
                console.log(`   实际: ${result}`);
                failed++;
            }
        } catch (error) {
            console.log(`❌ ${test.name}: 错误`);
            console.log(`   错误信息: ${error.message}`);
            failed++;
        }
    });
    
    console.log('\n测试结果:');
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    console.log(`总测试数: ${testData.length}`);
    
    if (failed === 0) {
        console.log('\n🎉 所有测试通过！');
        process.exit(0);
    } else {
        console.log('\n❌ 有测试失败，请检查代码！');
        process.exit(1);
    }
}

// 运行测试
runTests();