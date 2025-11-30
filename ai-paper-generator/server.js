const express = require('express');
const dotenv = require('dotenv');
const https = require('https');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const fileUpload = require('express-fileupload');
const compression = require('compression');
const PROMPT_PATH = path.join(__dirname, 'src', 'prompts', 'prompts.json');

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(express.json());
const shouldCompress = (req, res) => {
  if (req.path === '/api/generate') return false;
  return compression.filter(req, res);
};
app.use(compression({ filter: shouldCompress }));
// 开发环境禁用缓存，防止静态文件更新不生效
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// 文件上传配置
app.use(fileUpload({
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB文件大小限制
    },
    abortOnLimit: true,
    limitHandler: (req, res) => {
        res.status(413).json({ 
            error: '文件过大', 
            message: '上传的文件大小超过限制（最大5MB）'
        });
    },
    safeFileNames: true,
    preserveExtension: true,
    parseNested: true
}));

// 阻止访问后端目录，确保测试文件不被前端访问
app.use((req, res, next) => {
    if (req.path.startsWith('/backend')) {
        return res.status(404).send('Not Found');
    }
    next();
});

// 提供public目录下的静态文件（开发禁用缓存）
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, etag: true }));

// 提供src目录下的静态文件（CSS、JavaScript等）（开发禁用缓存）
app.use('/src', express.static(path.join(__dirname, 'src'), { maxAge: 0, etag: true }));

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

// DeepSeek API调用函数 - 支持流式响应
function callDeepSeekAPI(prompt, model = 'deepseek-chat', stream = false, res = null, systemPromptOverride = null) {
    return new Promise((resolve, reject) => {
        const apiUrl = new URL(process.env.DEEPSEEK_API_URL);
        const options = {
            hostname: apiUrl.hostname,
            path: apiUrl.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
            }
        };

        const requestBody = JSON.stringify({
            model: model,
            messages: [
                { role: 'system', content: systemPromptOverride || '你是一个专业的学术论文写作助手，能够生成高质量的论文内容。' },
                { role: 'user', content: prompt }
            ],
            max_tokens: 1000,
            temperature: 0.7,
            stream: stream // 请求流式响应
        });

        const req = https.request(options, (apiRes) => {
            let data = '';

            // 设置响应头
            if (stream && res) {
                res.setHeader('Content-Type', 'text/event-stream');
                res.setHeader('Cache-Control', 'no-cache');
                res.setHeader('Connection', 'keep-alive');
                res.setHeader('X-Accel-Buffering', 'no');
                if (typeof res.flushHeaders === 'function') res.flushHeaders();
            }

            apiRes.on('data', (chunk) => {
                if (stream && res) {
                    // 流式响应：直接将数据发送给客户端
                    res.write(chunk);
                } else {
                    // 非流式响应：累积数据
                    data += chunk;
                }
            });

            apiRes.on('end', () => {
                if (stream && res) {
                    // 流式响应结束
                    res.write('data: [DONE]\n\n');
                    res.end();
                    resolve();
                } else {
                    // 非流式响应：解析并返回完整数据
                    try {
                        const parsedData = JSON.parse(data);
                        if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                            resolve(parsedData);
                        } else {
                            reject(new Error(parsedData.error?.message || `API请求失败: ${apiRes.statusCode}`));
                        }
                    } catch (error) {
                        reject(new Error(`解析API响应失败: ${error.message}`));
                    }
                }
            });
        });

        req.setTimeout(30000, () => {
            req.destroy(new Error('请求超时'));
        });

        req.on('error', (error) => {
            if (stream && res) {
                res.status(500).json({ error: `API请求错误: ${error.message}` });
            }
            reject(new Error(`API请求错误: ${error.message}`));
        });

        req.write(requestBody);
        req.end();
    });
}

function localGenerateFallback(prompt, systemPromptOverride) {
    try {
        const text = String(prompt || '').replace(/\s+/g, ' ').trim();
        const isZh = /[\u4e00-\u9fa5]/.test(text);
        const head = text.slice(0, 600);
        const sentences = head.split(isZh ? /[。！？]/ : /[\.\?!]/).map(s => s.trim()).filter(Boolean);
        const summary = sentences.slice(0, 4).join(isZh ? '。' : '. ') + (isZh ? '。' : '.');
        const titleLine = (systemPromptOverride || '').split(/\n/)[0].trim();
        const header = titleLine ? (isZh ? `分析主题：${titleLine}` : `Topic: ${titleLine}`) : '';
        const preface = isZh ? '基于输入内容的非AI降级分析摘要：' : 'Fallback analysis summary (non-AI): ';
        const content = [header, preface + summary].filter(Boolean).join('\n');
        return { data: { content } };
    } catch {
        return { data: { content: '本地降级生成失败，请稍后重试' } };
    }
}

// DeepSeek JSON结构化提取
function callDeepSeekExtract(text, timeoutMs = 3000) {
    return new Promise((resolve, reject) => {
        try {
            const apiUrl = new URL(process.env.DEEPSEEK_API_URL);
            const options = {
                hostname: apiUrl.hostname,
                path: apiUrl.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
                }
            };

            const systemPrompt = '你是一名学术文献元数据抽取助手。严格返回JSON，包含字段title(字符串)、authors(字符串数组)、year(四位数字字符串)、abstract(清洗后的段落字符串)、keywords(字符串数组)。不要返回多余文字、不要包含注释。';
            const userPrompt = `从以下文献文本中识别并提取核心信息并返回JSON：\n\n${text}`;

            const requestBody = JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                max_tokens: 600,
                temperature: 0
            });

            const req = https.request(options, (apiRes) => {
            let data = '';

            apiRes.on('data', (chunk) => {
                data += chunk;
            });

            apiRes.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (apiRes.statusCode < 200 || apiRes.statusCode >= 300) {
                        return reject(new Error(parsed.error?.message || `API请求失败: ${apiRes.statusCode}`));
                    }
                    const content = parsed.choices?.[0]?.message?.content || '';
                    let result;
                    try {
                        // 尝试解析JSON
                        result = JSON.parse(content);
                    } catch (e) {
                        console.error('解析JSON失败，原始内容:', content);
                        // 尝试从内容中提取结构化信息
                        try {
                            // 提取标题
                            const titleMatch = content.match(/"title"\s*:\s*"([^"]+)"/);
                            const title = titleMatch ? titleMatch[1] : '';
                            
                            // 提取作者
                            const authorsMatch = content.match(/"authors"\s*:\s*\[([^\]]+)\]/);
                            const authors = authorsMatch ? authorsMatch[1].split(',').map(a => a.replace(/"/g, '').trim()) : [];
                            
                            // 提取年份
                            const yearMatch = content.match(/"year"\s*:\s*"([^"]+)"/);
                            const year = yearMatch ? yearMatch[1] : '';
                            
                            // 提取摘要
                            const abstractMatch = content.match(/"abstract"\s*:\s*"([^"]+)"/);
                            const abstract = abstractMatch ? abstractMatch[1] : '';
                            
                            // 提取关键词
                            const keywordsMatch = content.match(/"keywords"\s*:\s*\[([^\]]+)\]/);
                            const keywords = keywordsMatch ? keywordsMatch[1].split(',').map(k => k.replace(/"/g, '').trim()) : [];
                            
                            result = {
                                title,
                                authors,
                                year,
                                abstract,
                                keywords
                            };
                            console.log('从非JSON内容中提取的结构化信息:', result);
                        } catch (parseErr) {
                            console.error('从非JSON内容中提取结构化信息失败:', parseErr);
                            // 如果提取失败，返回空的结构化数据
                            result = {
                                title: '',
                                authors: [],
                                year: '',
                                abstract: content,
                                keywords: []
                            };
                        }
                    }
                    resolve(result);
                } catch (err) {
                    console.error('解析API响应失败，原始数据:', data);
                    reject(new Error(`解析API响应失败: ${err.message}`));
                }
            });
        });

            // 超时控制
            req.setTimeout(timeoutMs, () => {
                req.destroy(new Error('请求超时'));
            });

            req.on('error', (error) => {
                reject(new Error(`API请求错误: ${error.message}`));
            });

            req.write(requestBody);
            req.end();
        } catch (error) {
            reject(new Error(`调用DeepSeek失败: ${error.message}`));
        }
    });
}

// API端点
app.post('/api/generate', async (req, res) => {
    try {
        const { prompt, model, stream, systemPrompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: '缺少prompt参数' });
        }
        const start = Date.now();
        if (stream) {
            // 流式响应
            try {
                await callDeepSeekAPI(prompt, model, true, res, systemPrompt);
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'generate',
                        timestamp_ms: Date.now(),
                        duration_ms: Date.now() - start,
                        status: 'success',
                        stream: true,
                        prompt_len: String(prompt || '').length,
                        model: model || 'deepseek-chat'
                    };
                    fs.appendFileSync(path.join(logDir, 'generate_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}
            } catch (e) {
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'generate',
                        timestamp_ms: Date.now(),
                        duration_ms: Date.now() - start,
                        status: 'error',
                        stream: true,
                        prompt_len: String(prompt || '').length,
                        model: model || 'deepseek-chat',
                        error: e.message
                    };
                    fs.appendFileSync(path.join(logDir, 'generate_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}
                const fallback = localGenerateFallback(prompt, systemPrompt);
                res.json(fallback);
            }
        } else {
            // 传统JSON响应
            try {
                const result = await callDeepSeekAPI(prompt, model, false, null, systemPrompt);
                res.json(result);
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'generate',
                        timestamp_ms: Date.now(),
                        duration_ms: Date.now() - start,
                        status: 'success',
                        stream: false,
                        prompt_len: String(prompt || '').length,
                        model: model || 'deepseek-chat'
                    };
                    fs.appendFileSync(path.join(logDir, 'generate_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}
            } catch (e) {
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'generate',
                        timestamp_ms: Date.now(),
                        duration_ms: Date.now() - start,
                        status: 'fallback',
                        stream: false,
                        prompt_len: String(prompt || '').length,
                        model: model || 'deepseek-chat',
                        error: e.message
                    };
                    fs.appendFileSync(path.join(logDir, 'generate_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}
                const fallback = localGenerateFallback(prompt, systemPrompt);
                res.json(fallback);
            }
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



app.post('/api/analyze', async (req, res) => {
    try {
        const { text, model } = req.body;
        if (!text) {
            return res.status(400).json({ error: '缺少text参数' });
        }

        const prompt = `请分析以下文本，提供详细的分析结果：\n\n${text}`;
        const result = await callDeepSeekAPI(prompt, model);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/cite', async (req, res) => {
    try {
        const { reference, style } = req.body;
        if (!reference) {
            return res.status(400).json({ error: '缺少reference参数' });
        }

        const prompt = `请将以下参考文献转换为${style || 'APA'}格式：\n\n${reference}`;
        const result = await callDeepSeekAPI(prompt);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/extract', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text || typeof text !== 'string') {
            return res.status(400).json({ error: '缺少text参数或类型错误' });
        }

        let result;
        try {
            result = await callDeepSeekExtract(text, 10000);
        } catch (e) {
            const fallback = (function localExtractFallback(src){
                const s = String(src||'');
                const { hasAbstract, abstractText, keywords } = detectAbstractAndKeywords(s);
                const yearMatch = s.match(/\b(19\d{2}|20\d{2})\b/);
                const year = yearMatch ? yearMatch[1] : '';
                // Extract title from first non-empty line
                const lines = s.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
                const title = lines.length > 0 ? lines[0] : '';
                const firstLine = (s.split(/\r?\n/)[0]||'').trim();
                const authorCandidates = firstLine.split(/[，,;；]/).map(t=>t.trim()).filter(Boolean);
                const authors = authorCandidates.length>0 && authorCandidates[0].length<=64 ? [authorCandidates[0]] : [];
                return { title, authors, year, abstract: hasAbstract?abstractText:'', keywords };
            })(text);
            result = fallback;
            try {
                const logDir = path.join(__dirname, 'logs');
                if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                const audit = { type:'extract_core', timestamp_ms: Date.now(), status:'fallback', error: e.message };
                fs.appendFileSync(path.join(logDir, 'extract_audit.jsonl'), JSON.stringify(audit)+'\n');
            } catch {}
        }

        // 简单校验与规范化
        const title = String(result.title || '').trim();
        const authors = Array.isArray(result.authors) ? result.authors.map(a => String(a).trim()).filter(Boolean) : [];
        const year = String(result.year || '').trim();
        const yearValid = /^\d{4}$/.test(year) ? year : '';
        const abstract = String(result.abstract || '').trim();
        const keywords = Array.isArray(result.keywords) ? result.keywords.map(k => String(k).trim()).filter(Boolean) : [];

        // 审计日志
        try {
            const logDir = path.join(__dirname, 'logs');
            if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
            const audit = {
                type: 'extract_core',
                timestamp_ms: Date.now(),
                status: 'success',
                title_present: !!title,
                authors_count: authors.length,
                year_present: !!yearValid,
                keywords_count: keywords.length
            };
            fs.appendFileSync(path.join(logDir, 'extract_audit.jsonl'), JSON.stringify(audit) + '\n');
        } catch {}

        res.json({
            success: true,
            data: {
                title,
                authors,
                year: yearValid,
                abstract,
                keywords
            }
        });
    } catch (error) {
        try {
            const logDir = path.join(__dirname, 'logs');
            if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
            const audit = { type: 'extract_core', timestamp_ms: Date.now(), status: 'error', error: error.message };
            fs.appendFileSync(path.join(logDir, 'extract_audit.jsonl'), JSON.stringify(audit) + '\n');
        } catch {}
        res.status(500).json({ error: '抽取失败', message: error.message });
    }
});

// 自动摘要生成端点（30秒超时，审计日志）
app.post('/api/auto-abstract', async (req, res) => {
    const start = Date.now();
    try {
        const { fullText, operatorId, model } = req.body;
        if (!fullText || typeof fullText !== 'string') {
            return res.status(400).json({ error: '缺少fullText参数或类型错误' });
        }

        // 生成MD5用于溯源
        const md5 = crypto.createHash('md5').update(fullText).digest('hex');

        // 规范化模型版本记录
        const modelVersion = 'deepseek-v3.2';

        // 生成摘要
        const apiUrl = new URL(process.env.DEEPSEEK_API_URL);
        const options = {
            hostname: apiUrl.hostname,
            path: apiUrl.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
            }
        };

        const cjk = (fullText || '').match(/[\u4e00-\u9fa5]/g) || [];
        const ratio = cjk.length / Math.max(1, (fullText || '').length);
        const isChinese = ratio > 0.2;
        const systemPrompt = isChinese
          ? '你是学术摘要生成助手，需基于原文生成180字±30的中文学术摘要，按“背景、方法、结果、意义”四要素组织，严格遵守：不直接复制原文连续片段>8字、不引入原文未提及观点或数据、不改变原文结论倾向。仅输出摘要正文，不要任何附加说明。'
          : 'You are an academic summarization assistant. Produce a concise English abstract of 150–200 words covering background, methods, results, and significance. Do not copy long verbatim spans (>20 chars), do not introduce unsupported claims, and output only the abstract text with no extra commentary.';
        const userPrompt = isChinese
          ? `请基于以下文献全文生成摘要（中文）：\n\n${fullText}`
          : `Generate an English abstract from the following full text:\n\n${fullText}`;

        const requestBody = JSON.stringify({
            model: model || 'deepseek-chat',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            max_tokens: 800,
            temperature: 0.2
        });

        const apiReq = https.request(options, (apiRes) => {
            let data = '';
            apiRes.on('data', (chunk) => data += chunk);
            apiRes.on('end', () => {
                const end = Date.now();
                const durationMs = end - start;
                let abstractText = '';
                let errorMsg = null;
                try {
                    const parsed = JSON.parse(data);
                    if (apiRes.statusCode < 200 || apiRes.statusCode >= 300) {
                        errorMsg = parsed.error?.message || `API请求失败: ${apiRes.statusCode}`;
                    } else {
                        abstractText = (parsed.choices?.[0]?.message?.content || '').trim();
                    }
                } catch (e) {
                    errorMsg = `解析API响应失败: ${e.message}`;
                }

                // 审计日志记录
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'auto_abstract',
                        md5,
                        timestamp_ms: end,
                        duration_ms: durationMs,
                        model_version: modelVersion,
                        operator_id: operatorId || '',
                        status: errorMsg ? 'error' : 'success',
                        error: errorMsg || null,
                        status_code: apiRes.statusCode,
                        input_len: fullText.length,
                        is_chinese: isChinese
                    };
                    fs.appendFileSync(path.join(logDir, 'abstract_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch (e) {
                    // 静默失败，不影响响应
                }

                if (errorMsg) {
                    return res.status(502).json({ error: '摘要生成失败', message: errorMsg });
                }

                // 长度规范：中文180±30字；英文150–200词
                if (isChinese) {
                    const cn = abstractText.replace(/\s+/g, '');
                    if (cn.length > 210) abstractText = abstractText.slice(0, 210);
                    if (cn.length < 150) abstractText = abstractText + '。';
                } else {
                    const words = abstractText.trim().split(/\s+/);
                    if (words.length > 200) abstractText = words.slice(0,200).join(' ');
                    if (words.length < 150) abstractText = abstractText + '.';
                }

                // 返回结果与标注
                res.json({
                    success: true,
                    data: {
                        abstract: abstractText,
                        mark: '(本摘要由AI生成)',
                        meta: {
                            md5,
                            timestamp_ms: end,
                            duration_ms: durationMs,
                            model_version: modelVersion,
                            operator_id: operatorId || ''
                        }
                    }
                });
            });
        });

        // 30秒超时
        apiReq.setTimeout(30000, () => {
            apiReq.destroy(new Error('请求超时'));
        });
        apiReq.on('error', (err) => {
            const end = Date.now();
            const durationMs = end - start;
            try {
                const logDir = path.join(__dirname, 'logs');
                if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                const isChineseErr = ((fullText.match(/[\u4e00-\u9fa5]/g) || []).length / Math.max(1, fullText.length)) > 0.2;
                const audit = {
                    type: 'auto_abstract',
                    md5: crypto.createHash('md5').update(fullText).digest('hex'),
                    timestamp_ms: end,
                    duration_ms: durationMs,
                    model_version: 'deepseek-v3.2',
                    operator_id: operatorId || '',
                    status: 'error',
                    error: `API请求错误: ${err.message}`,
                    input_len: fullText.length,
                    is_chinese: isChineseErr
                };
                fs.appendFileSync(path.join(logDir, 'abstract_audit.jsonl'), JSON.stringify(audit) + '\n');
            } catch {}
            res.status(504).json({ error: '摘要生成超时或错误', message: err.message });
        });

        apiReq.write(requestBody);
        apiReq.end();
    } catch (error) {
        res.status(500).json({ error: '服务器内部错误', message: error.message });
    }
});

// 诊断信息聚合（迁移前端测试逻辑）
app.get('/api/diagnostics', async (req, res) => {
    try {
        const logDir = path.join(__dirname, 'logs');
        const files = ['upload_audit.jsonl', 'extract_audit.jsonl', 'abstract_audit.jsonl']
            .map(f => path.join(logDir, f));
        const readLast = (p) => {
            try {
                if (!fs.existsSync(p)) return [];
                const content = fs.readFileSync(p, 'utf8');
                const lines = content.trim().split(/\r?\n/).filter(Boolean);
                return lines.slice(-50).map(l => JSON.parse(l));
            } catch (e) {
                return [];
            }
        };
        const data = {
            upload: readLast(files[0]),
            extract: readLast(files[1]),
            abstract: readLast(files[2])
        };
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ error: '诊断信息获取失败', message: error.message });
    }
});

// PDF文件上传和处理端点
app.post('/api/upload-pdf', async (req, res) => {
    try {
        if (!req.files) {
            return res.status(400).json({ error: '缺少文件', message: '请选择要上传的PDF文件' });
        }

        const files = Array.isArray(req.files.pdfFile) ? req.files.pdfFile : (req.files.pdfFile ? [req.files.pdfFile] : []);
        if (files.length === 0) {
            return res.status(400).json({ error: '缺少文件', message: '请选择要上传的PDF文件' });
        }

        const results = [];
        for (const pdfFile of files) {
            if (pdfFile.mimetype !== 'application/pdf' && !pdfFile.name.toLowerCase().endsWith('.pdf')) {
                results.push({
                    fileName: pdfFile.name,
                    error: '文件类型错误',
                    message: '请上传PDF格式的文件'
                });
                continue;
            }

            const tempDir = path.join(__dirname, 'temp');
            if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
            const tempFilePath = path.join(tempDir, `${Date.now()}_${pdfFile.name}`);

            // 保存
            await pdfFile.mv(tempFilePath);

            try {
                const pdfText = await extractTextFromPDF(tempFilePath);
                let abstractText = '';
                let keywords = [];
                const detection = detectAbstractAndKeywords(pdfText);
                if (detection.hasAbstract) {
                    abstractText = detection.abstractText;
                    keywords = detection.keywords;
                } else {
                    try {
                        const autoAbs = await callDeepSeekAutoAbstract(pdfText);
                        abstractText = autoAbs.abstract;
                    } catch (e) {
                        abstractText = generateSummary(pdfText);
                    }
                    try {
                        const extractedCore = await callDeepSeekExtract(pdfText, 10000);
                        if (Array.isArray(extractedCore.keywords)) {
                            keywords = extractedCore.keywords.map(k => String(k).trim()).filter(Boolean);
                        }
                    } catch {}
                }

                // 审计日志
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'upload_pdf',
                        file_name: pdfFile.name,
                        file_size: pdfFile.size,
                        timestamp_ms: Date.now(),
                        status: 'success'
                    };
                    fs.appendFileSync(path.join(logDir, 'upload_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}

                results.push({
                    fileName: pdfFile.name,
                    fileSize: pdfFile.size,
                    fileType: pdfFile.mimetype,
                    text: pdfText,
                    summary: abstractText,
                    keywords,
                    wordCount: pdfText.split(/\s+/).length,
                    charCount: pdfText.length
                });
            } catch (extractError) {
                try {
                    const logDir = path.join(__dirname, 'logs');
                    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
                    const audit = {
                        type: 'upload_pdf',
                        file_name: pdfFile.name,
                        file_size: pdfFile.size,
                        timestamp_ms: Date.now(),
                        status: 'error',
                        error: extractError.message
                    };
                    fs.appendFileSync(path.join(logDir, 'upload_audit.jsonl'), JSON.stringify(audit) + '\n');
                } catch {}

                results.push({
                    fileName: pdfFile.name,
                    error: 'PDF处理失败',
                    message: `处理PDF文件时发生错误: ${extractError.message}`
                });
            } finally {
                // 清理
                try { fs.unlinkSync(tempFilePath); } catch {}
            }
        }

        res.json({ success: true, message: '批量PDF处理完成', data: results });
    } catch (error) {
        console.error('文件上传失败:', error);
        res.status(500).json({ error: '文件上传失败', message: `上传文件时发生错误: ${error.message}` });
    }
});

// 从PDF中提取文本
async function extractTextFromPDF(filePath) {
    try {
        // 动态导入pdf-parse库
        const pdfParse = (await import('pdf-parse')).default;
        
        // 读取文件
        const dataBuffer = fs.readFileSync(filePath);
        
        // 改进的PDF解析配置
        const parseOptions = {
            max: 100, // 最多处理100页
            version: 'v1.10.100', // 指定PDF.js版本
            // 添加更多配置选项，提高解析成功率
            cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.10.377/cmaps/',
            cMapPacked: true,
            disableFontFace: true,
            disableRange: false,
            disableStream: false,
            disableAutoFetch: false,
            docBaseUrl: ''
        };
        
        // 10秒超时，增加超时时间以处理大文件
        const result = await Promise.race([
            pdfParse(dataBuffer, parseOptions),
            new Promise((_, reject) => setTimeout(() => reject(new Error('PDF解析超时')), 10000))
        ]);
        
        // 清理提取的文本，移除多余的空白字符和换行符
        let extractedText = result.text || '';
        if (extractedText) {
            // 移除多余的空白字符和换行符
            extractedText = extractedText
                .replace(/\s+/g, ' ') // 替换多个空白字符为单个空格
                .replace(/\n+/g, '\n') // 替换多个换行符为单个换行符
                .trim(); // 移除首尾空白
        }
        
        return extractedText;
    } catch (error) {
        console.error('PDF文本提取失败:', error);
        console.error('错误堆栈:', error.stack);
        
        // 降级方案：返回空字符串，避免整个上传过程失败
        return '';
    }
}
// 粗略检测与提取摘要与关键词
function detectAbstractAndKeywords(text) {
    try {
        const src = String(text || '');
        const normalized = src.replace(/\r\n/g, '\n');
        
        // 改进的摘要和关键词检测逻辑
        const abstractMarkers = [
            /摘要\s*[：:]?/mi, 
            /Abstract\s*[：:]?/mi,
            /\s*摘要\s*/mi,
            /\s*Abstract\s*/mi
        ];
        
        const keywordMarkers = [
            /关键词\s*[：:]?/mi, 
            /Keywords\s*[：:]?/mi,
            /\s*关键词\s*/mi,
            /\s*Keywords\s*/mi
        ];
        
        let abstractText = '';
        let keywords = [];
        
        // 1. 检测摘要
        for (const m of abstractMarkers) {
            const matches = [...normalized.matchAll(m)];
            if (matches.length > 0) {
                // 找到所有匹配的摘要标记
                for (const match of matches) {
                    const start = match.index + match[0].length;
                    const rest = normalized.slice(start);
                    
                    // 找到下一个标记（关键词或引言）
                    const nextIdx = (() => {
                        const nextKeys = keywordMarkers.map(r => rest.search(r)).filter(i => i >= 0);
                        const nextIntro = [/引言\s*[：:]?/mi, /Introduction\s*[：:]?/mi].map(r => rest.search(r)).filter(i => i >= 0);
                        const candidates = [...nextKeys, ...nextIntro].filter(i => i >= 0);
                        if (!candidates.length) return -1;
                        return Math.min(...candidates);
                    })();
                    
                    // 提取摘要文本
                    const candidateAbstract = (nextIdx > 0 ? rest.slice(0, nextIdx) : rest).trim().replace(/\n{2,}/g, '\n');
                    
                    // 选择最长的摘要作为最终结果
                    if (candidateAbstract.length > abstractText.length) {
                        abstractText = candidateAbstract;
                    }
                }
                
                if (abstractText.length > 0) break;
            }
        }
        
        // 如果没有找到摘要标记，尝试使用整个文本的前200个字符作为摘要
        if (!abstractText) {
            abstractText = normalized.slice(0, 200) + (normalized.length > 200 ? '...' : '');
        }
        
        // 2. 检测关键词
        for (const m of keywordMarkers) {
            const matches = [...normalized.matchAll(m)];
            if (matches.length > 0) {
                // 找到所有匹配的关键词标记
                for (const match of matches) {
                    const start = match.index + match[0].length;
                    const rest = normalized.slice(start);
                    
                    // 提取关键词行
                    const keywordLines = rest.split('\n').filter(line => line.trim().length > 0);
                    if (keywordLines.length > 0) {
                        const firstLine = keywordLines[0].trim();
                        // 支持多种关键词分隔符
                        const keywordList = firstLine.split(/[，,；;；、\s]+/).map(s => s.trim()).filter(Boolean);
                        if (keywordList.length > 0) {
                            keywords = keywordList;
                            break;
                        }
                    }
                }
                
                if (keywords.length > 0) break;
            }
        }
        
        return { 
            hasAbstract: !!abstractText, 
            abstractText: abstractText, 
            keywords: keywords 
        };
    } catch (e) {
        console.error('检测摘要和关键词失败:', e);
        return { 
            hasAbstract: false, 
            abstractText: '', 
            keywords: [] 
        };
    }
}

// 通过DeepSeek生成摘要（内部复用auto-abstract逻辑）
function callDeepSeekAutoAbstract(fullText, operatorId = 'upload') {
    return new Promise((resolve, reject) => {
        try {
            const apiUrl = new URL(process.env.DEEPSEEK_API_URL);
            const options = {
                hostname: apiUrl.hostname,
                path: apiUrl.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
                }
            };
            const systemPrompt = '你是学术摘要生成助手，需基于原文生成300字±20的中文学术摘要，按“背景、方法、结果、意义”四要素组织，严格遵守：不直接复制原文连续片段>8字、不引入原文未提及观点或数据、不改变原文结论倾向。仅输出摘要正文，不要任何附加说明。';
            const userPrompt = `请基于以下文献全文生成摘要（中文）：\n\n${fullText}`;
            const requestBody = JSON.stringify({
                model: 'deepseek-chat',
                messages: [ { role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt } ],
                max_tokens: 800,
                temperature: 0.2
            });
            const apiReq = https.request(options, (apiRes) => {
                let data = '';
                apiRes.on('data', (chunk) => data += chunk);
                apiRes.on('end', () => {
                    try {
                        const parsed = JSON.parse(data);
                        if (apiRes.statusCode < 200 || apiRes.statusCode >= 300) {
                            return reject(new Error(parsed.error?.message || `API请求失败: ${apiRes.statusCode}`));
                        }
                        const abstractText = (parsed.choices?.[0]?.message?.content || '').trim();
                        resolve({ abstract: abstractText, mark: '(本摘要由AI生成)' });
                    } catch (e) {
                        reject(new Error(`解析API响应失败: ${e.message}`));
                    }
                });
            });
            apiReq.setTimeout(15000, () => apiReq.destroy(new Error('请求超时')));
            apiReq.on('error', (err) => reject(new Error(`API请求错误: ${err.message}`)));
            apiReq.write(requestBody);
            apiReq.end();
        } catch (e) { reject(e); }
    });
}

// 生成文本摘要
function generateSummary(text, maxSentences = 5) {
    try {
        // 简单的摘要生成算法：提取前maxSentences个句子
        // 实际项目中可以使用更复杂的算法，如TF-IDF或机器学习模型
        
        // 清理文本
        const cleanedText = text
            .replace(/\s+/g, ' ') // 替换多个空格为单个空格
            .replace(/\n+/g, ' ') // 替换换行符为空格
            .trim();
        
        // 分割句子
        const sentences = cleanedText.split(/[.!?]+/)
            .map(sentence => sentence.trim())
            .filter(sentence => sentence.length > 0);
        
        // 提取前maxSentences个句子作为摘要
        const summarySentences = sentences.slice(0, maxSentences);
        
        // 组合摘要
        const summary = summarySentences.join('. ') + (summarySentences.length > 0 ? '.' : '');
        
        return summary;
    } catch (error) {
        console.error('摘要生成失败:', error);
        throw new Error(`摘要生成失败: ${error.message}`);
    }
}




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

// 文献上传API端点
app.post('/api/literature/upload', async (req, res) => {
    try {
        if (!req.files) {
            return res.status(400).json({ error: '缺少文件', message: '请选择要上传的文献文件' });
        }

        const files = Array.isArray(req.files.literatureFile) ? req.files.literatureFile : (req.files.literatureFile ? [req.files.literatureFile] : []);
        if (files.length === 0) {
            return res.status(400).json({ error: '缺少文件', message: '请选择要上传的文献文件' });
        }

        const results = [];
        const metadata = getLiteratureMetadata();

        for (const file of files) {
            // 验证文件类型
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'application/x-latex'];
            if (!allowedTypes.includes(file.mimetype) && !file.name.toLowerCase().endsWith('.tex')) {
                results.push({
                    fileName: file.name,
                    error: '文件类型错误',
                    message: '只支持PDF、Word、TXT和LaTeX格式的文件'
                });
                continue;
            }

            // 生成唯一ID和存储路径
            const id = generateUniqueId();
            const fileExtension = path.extname(file.name);
            const storagePath = path.join(LITERATURE_STORAGE_PATH, `${id}${fileExtension}`);

            // 保存文件
            await file.mv(storagePath);

            // 提取文件内容
            let fullText = '';
            let extractedMetadata = {};

            // 首先提取文件内容，确保无论元数据提取是否成功，都能保留文件内容
            try {
                console.log('开始提取文件内容...');
                console.log('文件路径:', storagePath);
                console.log('文件类型:', file.mimetype);
                console.log('文件名称:', file.name);
                
                // 验证文件是否存在
                if (!fs.existsSync(storagePath)) {
                    throw new Error('文件保存失败，无法找到保存的文件');
                }
                
                console.log('文件存在，开始提取内容...');
                
                // 根据文件类型提取内容
                if (file.mimetype === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
                    // PDF文件
                    console.log('提取PDF文件内容...');
                    fullText = await extractTextFromPDF(storagePath);
                } else if (file.mimetype === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
                    // TXT文件 - 尝试多种编码
                    console.log('提取TXT文件内容...');
                    try {
                        console.log('尝试UTF-8编码读取...');
                        fullText = fs.readFileSync(storagePath, 'utf8');
                        console.log('UTF-8编码读取成功');
                    } catch (utf8Error) {
                        console.error('UTF-8编码读取失败，尝试GBK编码:', utf8Error);
                        try {
                            console.log('尝试GBK编码读取...');
                            fullText = fs.readFileSync(storagePath, 'gbk');
                            console.log('GBK编码读取成功');
                        } catch (gbkError) {
                            console.error('GBK编码读取失败，使用默认编码:', gbkError);
                            console.log('使用默认编码读取...');
                            fullText = fs.readFileSync(storagePath, 'utf8');
                        }
                    }
                } else if (file.mimetype === 'application/msword' || file.name.toLowerCase().endsWith('.doc')) {
                    // Word DOC文件（简化处理，仅提取文本）
                    console.log('提取DOC文件内容...');
                    fullText = 'DOC文件内容提取功能暂未实现';
                } else if (file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.toLowerCase().endsWith('.docx')) {
                    // Word DOCX文件（简化处理，仅提取文本）
                    console.log('提取DOCX文件内容...');
                    fullText = 'DOCX文件内容提取功能暂未实现';
                } else if (file.mimetype === 'application/x-latex' || file.name.toLowerCase().endsWith('.tex')) {
                    // LaTeX文件
                    console.log('提取LaTeX文件内容...');
                    fullText = fs.readFileSync(storagePath, 'utf8');
                } else {
                    // 其他文件类型
                    console.log('提取其他类型文件内容...');
                    fullText = `不支持的文件类型：${file.mimetype}`;
                }
                
                console.log(`提取文件内容成功，文件类型: ${file.mimetype}，内容长度: ${fullText.length}`);
                console.log(`文件内容前50个字符: ${fullText.substring(0, 50)}...`);
            } catch (e) {
                console.error('提取文件内容失败:', e);
                console.error('错误堆栈:', e.stack);
                fullText = '';
            }
            
            // 然后提取元数据，无论文件内容提取是否成功，都尝试提取元数据
            try {
                if (fullText) {
                    // 只有当文件内容提取成功时，才尝试调用DeepSeek API提取元数据
                    extractedMetadata = await callDeepSeekExtract(fullText, 10000);
                } else {
                    // 文件内容提取失败，使用本地降级方案
                    throw new Error('文件内容为空，无法提取元数据');
                }
            } catch (e) {
                console.error('提取元数据失败:', e);
                // 使用本地降级方案
                const detection = detectAbstractAndKeywords(fullText);
                const yearMatch = fullText.match(/\b(19\d{2}|20\d{2})\b/);
                
                // 从文件内容中提取标题
                let title = file.name.replace(/\.[^/.]+$/, ""); // 默认使用文件名（不含扩展名）
                if (fullText) {
                    // 改进的标题提取逻辑，支持多种格式
                    try {
                        // 1. 尝试从全文中提取标题（第一行或第一个完整句子）
                        const lines = fullText.split(/\r?\n/).filter(line => line.trim().length > 0);
                        if (lines.length > 0) {
                            // 尝试找到第一个非空行作为标题
                            let candidateTitle = '';
                            for (const line of lines) {
                                const trimmedLine = line.trim();
                                // 标题通常长度适中，不包含特殊字符，并且不是纯数字或日期
                                if (trimmedLine.length > 5 && trimmedLine.length < 200 && !/^\d+$/.test(trimmedLine)) {
                                    candidateTitle = trimmedLine;
                                    break;
                                }
                            }
                            
                            // 如果找到了合适的标题候选，使用它
                            if (candidateTitle) {
                                title = candidateTitle;
                            }
                        }
                    } catch (e) {
                        console.error('提取标题失败:', e);
                        // 提取失败时，使用默认标题
                        title = file.name.replace(/\.[^/.]+$/, "");
                    }
                }
                
                extractedMetadata = {
                    title: title,
                    authors: [],
                    year: yearMatch ? yearMatch[1] : '',
                    abstract: detection.abstractText || (fullText ? fullText.substring(0, 200) + '...' : ''),
                    keywords: detection.keywords
                };
            }

            // 生成规范的文献名称
            let literatureName = file.name.replace(/\.[^/.]+$/, ""); // 默认使用文件名（不含扩展名）
            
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
                
                // 更新提取的元数据中的标题
                extractedMetadata.title = literatureName;
            } catch (e) {
                console.error('生成文献名称失败:', e);
                // 名称生成失败时，使用默认名称
                literatureName = file.name.replace(/\.[^/.]+$/, "");
                extractedMetadata.title = literatureName;
            }
            
            // 创建文献元数据
            const literatureMetadata = {
                id: id,
                fileName: literatureName,
                originalName: file.name,
                fileType: file.mimetype,
                fileSize: file.size,
                filePath: storagePath,
                fullText: fullText,
                metadata: extractedMetadata,
                uploadedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                status: 'processed'
            };

            // 添加到元数据列表
            metadata.push(literatureMetadata);
            saveLiteratureMetadata(metadata);

            // 返回结果
            results.push({
                id: id,
                fileName: file.name,
                fileType: file.mimetype,
                fileSize: file.size,
                uploadedAt: literatureMetadata.uploadedAt,
                status: 'success'
            });
        }

        res.json({ success: true, message: '文献上传成功', data: results });
    } catch (error) {
        console.error('文献上传失败:', error);
        res.status(500).json({ error: '文献上传失败', message: error.message });
    }
});

// 获取文献列表API端点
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
                title: item.metadata?.title || '',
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

// 获取文献详情API端点
app.get('/api/literature/:id', (req, res) => {
    try {
        const id = req.params.id;
        const metadata = getLiteratureMetadata();
        const literature = metadata.find(item => item.id === id);

        if (!literature) {
            return res.status(404).json({ error: '文献不存在', message: '未找到指定的文献' });
        }

        res.json({ success: true, data: literature });
    } catch (error) {
        console.error('获取文献详情失败:', error);
        res.status(500).json({ error: '获取文献详情失败', message: error.message });
    }
});

// 删除文献API端点
app.delete('/api/literature/:id', (req, res) => {
    try {
        const id = req.params.id;
        const metadata = getLiteratureMetadata();
        const literatureIndex = metadata.findIndex(item => item.id === id);

        if (literatureIndex === -1) {
            return res.status(404).json({ error: '文献不存在', message: '未找到指定的文献' });
        }

        const literature = metadata[literatureIndex];

        // 删除文件
        if (fs.existsSync(literature.filePath)) {
            fs.unlinkSync(literature.filePath);
        }

        // 从元数据中删除
        metadata.splice(literatureIndex, 1);
        saveLiteratureMetadata(metadata);

        res.json({ success: true, message: '文献删除成功' });
    } catch (error) {
        console.error('删除文献失败:', error);
        res.status(500).json({ error: '删除文献失败', message: error.message });
    }
});

// 健康检查端点
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'DeepSeek API服务运行正常' });
});

// 获取提示配置
app.get('/api/prompts', (req, res) => {
    try {
        const prompts = JSON.parse(fs.readFileSync(PROMPT_PATH, 'utf8'));
        res.json({ success: true, data: prompts });
    } catch (error) {
        res.status(500).json({ error: '获取提示配置失败', message: error.message });
    }
});

// 更新提示配置
app.put('/api/prompts', (req, res) => {
    try {
        const newPrompts = req.body;
        fs.writeFileSync(PROMPT_PATH, JSON.stringify(newPrompts, null, 2));
        res.json({ success: true, message: '提示配置更新成功' });
    } catch (error) {
        res.status(500).json({ error: '更新提示配置失败', message: error.message });
    }
});

// 生成特定类型的分析内容
app.post('/api/analyze/:type', async (req, res) => {
    try {
        const { type } = req.params;
        const { text, profession = '通用' } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: '缺少text参数' });
        }
        
        // 读取提示配置
        const prompts = JSON.parse(fs.readFileSync(PROMPT_PATH, 'utf8'));
        
        // 获取对应的提示模板
        const sceneMap = prompts.scene_map.analysis_tabs;
        const promptKey = sceneMap[type];
        
        if (!promptKey || !prompts.scenarios[promptKey]) {
            return res.status(400).json({ error: '无效的分析类型', message: `不支持的分析类型: ${type}` });
        }
        
        const scenario = prompts.scenarios[promptKey];
        
        // 构建系统提示
        const systemPrompt = scenario.identity_template + '\n' + scenario.content_guidelines;
        
        // 构建用户提示
        const userPrompt = `请分析以下文献内容，生成${type === 'basic-info' ? '基本信息' : type === 'research-background' ? '研究背景' : type === 'research-methods' ? '研究方法' : '综合报告'}：\n\n${text}`;
        
        // 调用DeepSeek API
        const result = await callDeepSeekAPI(userPrompt, 'deepseek-chat', false, null, systemPrompt);
        
        // 提取生成的内容
        const generatedContent = result.choices?.[0]?.message?.content || '';
        
        res.json({ success: true, data: { content: generatedContent, type, promptKey } });
    } catch (error) {
        console.error('生成分析内容失败:', error);
        res.status(500).json({ error: '生成分析内容失败', message: error.message });
    }
});

// 测试端点
app.get('/api/test', (req, res) => {
    res.json({ success: true, message: '测试端点工作正常' });
});

// 测试文献端点
app.get('/api/literature-test', (req, res) => {
    res.json({ success: true, message: '文献测试端点工作正常' });
});

// 版本与构建信息
const BUILD_VERSION = Date.now();
app.get('/api/version', (req, res) => {
    res.json({ version: BUILD_VERSION });
});

// 提示词相关API
app.get('/api/prompts', (req, res) => {
  try {
    if (!fs.existsSync(PROMPT_PATH)) {
      return res.json({ scenarios: {}, profession_map: {} });
    }
    const data = JSON.parse(fs.readFileSync(PROMPT_PATH, 'utf8'));
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: '读取提示词失败', message: e.message });
  }
});

app.put('/api/prompts', (req, res) => {
  try {
    const incoming = req.body || {};
    if (typeof incoming !== 'object' || !incoming.scenarios || !incoming.profession_map) {
      return res.status(400).json({ error: '格式错误', message: '需要包含scenarios与profession_map' });
    }
    const dir = path.dirname(PROMPT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(PROMPT_PATH, JSON.stringify(incoming, null, 2), 'utf8');
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: '写入提示词失败', message: e.message });
  }
});

// 生成论文主题API
app.post('/api/generate-topics', async (req, res) => {
    try {
        const { keywords, profession } = req.body;
        if (!keywords) return res.status(400).json({ error: '缺少keywords参数' });
        
        // 生成论文主题的提示词
        const systemPrompt = '你是一位专业的学术研究顾问，擅长根据关键词生成相关性高、创新性强且具有研究可行性的论文主题。请结合最新的学术资源、研究趋势和文献信息，生成若干个高质量的论文主题。';
        const userPrompt = `请根据以下关键词和专业，生成5-8个相关性高、创新性强且具有研究可行性的论文主题：\n\n关键词：${keywords}\n专业：${profession || '无'}\n\n要求：\n1. 主题应具体、明确，具有研究价值\n2. 主题应结合最新的研究趋势和学术热点\n3. 主题应具有可行性，能够通过学术研究完成\n4. 主题应涵盖不同的研究视角和方法\n5. 请以列表形式返回，每个主题占一行，不要添加任何编号或前缀`;
        
        const result = await callDeepSeekAPI(userPrompt, 'deepseek-chat', false, null, systemPrompt);
        
        // 提取生成的内容
        const generatedContent = result.choices?.[0]?.message?.content || '';
        
        res.json({ result: generatedContent });
    } catch (error) {
        console.error('生成论文主题失败:', error);
        res.status(500).json({ error: `生成论文主题失败: ${error.message}` });
    }
});

// 全局错误处理
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
});

// 未匹配的API路由
app.use('/api', (req, res, next) => {
    res.status(404).json({ error: '未找到API端点' });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log('API端点:');
    console.log(`- POST http://localhost:${PORT}/api/generate - 生成论文内容`);
    console.log(`- POST http://localhost:${PORT}/api/analyze - 分析文本`);
    console.log(`- POST http://localhost:${PORT}/api/cite - 生成引用`);
    console.log(`- POST http://localhost:${PORT}/api/upload-pdf - 上传和处理PDF文件`);
    console.log(`- POST http://localhost:${PORT}/api/auto-abstract - 生成文献摘要`);
    console.log(`- POST http://localhost:${PORT}/api/generate-topics - 生成论文主题`);
    console.log(`- POST http://localhost:${PORT}/api/literature/upload - 上传文献到文献库`);
    console.log(`- GET http://localhost:${PORT}/api/literature - 获取文献列表`);
    console.log(`- GET http://localhost:${PORT}/api/literature/:id - 获取文献详情`);
    console.log(`- DELETE http://localhost:${PORT}/api/literature/:id - 删除文献`);
    console.log(`- GET http://localhost:${PORT}/api/health - 健康检查`);
});