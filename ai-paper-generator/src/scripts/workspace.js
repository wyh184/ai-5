document.addEventListener('DOMContentLoaded',function(){
const state={profession:'',keywords:'',mode:'standard',length:'medium',customLength:'',topics:[],selectedLiterature:new Set()};
const qs=(s)=>document.querySelector(s);
const qsa=(s)=>Array.from(document.querySelectorAll(s));
const el={profession:qs('#paper-profession'),keywords:qs('#paper-keywords'),topicsBtn:qs('#generate-topics'),topicsBox:qs('#generated-topics'),clearBtn:qs('#clear-workspace-data'),modeRadios:qsa('input[name="writing-mode"]'),lengthSel:qs('#paper-length'),customWrap:qs('#custom-length'),generateBtn:qs('#generate-content'),recentBox:qs('#recent-uploads-list'),paperTitle:qs('.paper-title'),editorTextarea:qs('.editor-textarea'),moreBtn:qs('#more-literature-btn'),modal:qs('#literature-modal'),modalClose:qs('#modal-close'),modalCancel:qs('#modal-cancel'),modalConfirm:qs('#modal-confirm'),literatureSearchInput:qs('#literature-search-input'),literatureSearchBtn:qs('#literature-search-btn'),literatureList:qs('#literature-list'),literaturePagination:qs('#literature-pagination')};
function sanitize(str){return String(str).replace(/[\u0000-\u001F\u007F]/g,'');}
function updateCount(){const v=el.keywords.value||'';const n=v.length;const g=qs('.keyword-input-group');if(g)g.setAttribute('data-count',`字数: ${n}/50`);} 
function updateWordCount(){const v=el.editorTextarea.value||'';const n=v.length;const wc=qs('.word-count');if(wc)wc.textContent=`字数: ${n}`;} 
function validProfession(){return !!(el.profession&&el.profession.value);} 
function validKeywords(){const raw=el.keywords.value||'';const val=sanitize(raw);if(val!==raw)el.keywords.value=val;updateCount();return val.length>0&&val.length<=50;} 
function validMode(){return el.modeRadios.some(r=>r.checked);} 
function validLength(){if(!el.lengthSel)return false;const v=el.lengthSel.value;return v&&((v!=='custom')||(qs('#custom-length input')&&qs('#custom-length input').value));}
function updateGenerateTopicsState(){const ok=validProfession()&&validKeywords();if(el.topicsBtn){el.topicsBtn.disabled=!ok;el.topicsBtn.classList.toggle('btn-primary',ok);el.topicsBtn.classList.toggle('btn-secondary',!ok);} }
function updateGenerateContentState(){const ok=validMode()&&validLength();if(el.generateBtn){el.generateBtn.disabled=!ok;}}
function persist(){const data={profession:el.profession?el.profession.value:'',keywords:el.keywords?el.keywords.value:'',mode:el.modeRadios.find(r=>r.checked)?.value||'standard',length:el.lengthSel?el.lengthSel.value:'',customLength:qs('#custom-length input')?qs('#custom-length input').value:'',topics:el.topicsBox?el.topicsBox.innerHTML:'',selectedLiterature:Array.from(state.selectedLiterature)};localStorage.setItem('workspace',JSON.stringify(data));}
function load(){try{const data=JSON.parse(localStorage.getItem('workspace')||'{}');if(el.profession&&data.profession)el.profession.value=data.profession;if(el.keywords&&data.keywords)el.keywords.value=data.keywords;const mr=el.modeRadios.find(r=>r.value===data.mode);if(mr)mr.checked=true;if(el.lengthSel&&data.length)el.lengthSel.value=data.length;const ci=qs('#custom-length input');if(ci&&data.customLength)ci.value=data.customLength;if(el.topicsBox&&data.topics)el.topicsBox.innerHTML=data.topics;if(data.selectedLiterature)state.selectedLiterature=new Set(data.selectedLiterature);updateCount();}catch(e){console.error('加载数据失败:',e);}}
async function buildTopics(keywords,profession){
    try{
        const response=await fetch('/api/generate-topics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({keywords,profession})});
        const data=await response.json();
        if(!response.ok){
            throw new Error(data.error||'生成主题失败');
        }
        return data.result;
    }catch(error){
        console.error('API调用失败，使用本地降级方案:',error);
        // 本地降级方案：生成一些预设的主题列表
        const localTopics = [
            '基于人工智能的体育电竞研究现状与发展趋势',
            '体育电竞与传统体育的融合路径与创新模式研究',
            '体育电竞产业的经济价值与市场前景分析',
            '体育电竞选手的训练方法与心理调适研究',
            '体育电竞赛事的组织与管理策略研究',
            '体育电竞文化的形成与社会影响分析',
            '体育电竞与传统体育的规则比较研究',
            '体育电竞对青少年身心健康的影响研究'
        ];
        return localTopics.join('\n');
    }
}

// 文献选择功能
function toggleLiteratureSelection(id){
    if(state.selectedLiterature.has(id)){
        state.selectedLiterature.delete(id);
    }else{
        state.selectedLiterature.add(id);
    }
    persist();
    updateLiteratureSelectionUI();
}

function updateLiteratureSelectionUI(){
    // 更新最近文献列表中的选择状态
    const recentItems=qsa('.recent-item');
    recentItems.forEach(item=>{
        const id=item.dataset.id;
        if(state.selectedLiterature.has(id)){
            item.classList.add('selected');
        }else{
            item.classList.remove('selected');
        }
    });
}

// 渲染文献列表
function renderLiteratureList(list, container){
    if(!container)return;
    container.innerHTML=list.length?list.map(i=>`<div class="literature-item" data-id="${i.id}"><div class="checkbox"></div><div class="item-content"><div class="item-title">${i.title}</div><div class="item-meta"><span>${(i.author||'未知作者')}</span><span>${i.year||''}</span></div></div></div>`).join(''):`<div class="result-empty">暂无文献</div>`;
}

// 文献弹窗功能
function showLiteratureModal(){
    if(!el.modal)return;
    el.modal.classList.add('show');
    // 加载所有文献并显示
    const allLiterature=JSON.parse(localStorage.getItem('literature')||'[]').sort((a,b)=>new Date(b.uploadedAt)-new Date(a.uploadedAt));
    renderLiteratureList(allLiterature,el.literatureList);
    updateModalLiteratureSelection();
}

function hideLiteratureModal(){
    if(!el.modal)return;
    el.modal.classList.remove('show');
}

function updateModalLiteratureSelection(){
    // 更新弹窗中文献的选择状态
    const literatureItems=qsa('.literature-item');
    literatureItems.forEach(item=>{
        const id=item.dataset.id;
        if(state.selectedLiterature.has(id)){
            item.classList.add('selected');
        }else{
            item.classList.remove('selected');
        }
    });
}

// 文献搜索功能
function searchLiterature(query){
    const allLiterature=JSON.parse(localStorage.getItem('literature')||'[]');
    const filtered=allLiterature.filter(item=>{
        const title=item.title||'';
        const author=item.author||'';
        const keywords=item.keywords||'';
        return title.includes(query)||author.includes(query)||keywords.includes(query);
    });
    renderLiteratureList(filtered,el.literatureList);
    updateModalLiteratureSelection();
}

// 生成论文内容功能
async function generateContent(){
    if(!el.generateBtn || !el.editorTextarea)return;
    
    // 收集用户输入信息
    const paperTitle=el.paperTitle?.value||'新建学术论文';
    const selectedTopic=qsa('.generated-topic-item').find(item=>item.classList.contains('selected'))?.textContent.trim()||'';
    const selectedLiterature=Array.from(state.selectedLiterature);
    const writingMode=el.modeRadios.find(r=>r.checked)?.value||'standard';
    const paperLength=el.lengthSel?.value||'medium';
    const customLength=qs('#custom-length input')?.value||'';
    
    // 构建提示词
    const literatureList=JSON.parse(localStorage.getItem('literature')||'[]');
    const selectedLiteratureDetails=selectedLiterature.map(id=>{
        const lit=literatureList.find(l=>l.id===id);
        return lit?`${lit.title} - ${lit.author||'未知作者'} (${lit.year||'未知年份'})`:'未知文献';
    });
    
    // 确定写作模式和专业程度
    const modeDesc=writingMode === 'standard' ? '适用于常识类创作，响应更快' : '适用于深度学术思考与创作，内容更精准专业';
    const lengthDesc=paperLength === 'short' ? '短篇（约2000字）' : paperLength === 'medium' ? '毕业/课程范文（约5000字）' : paperLength === 'long' ? '长篇（约10000字）' : `自定义（${customLength}字）`;
    
    let prompt=`请根据以下信息生成一篇具有严谨逻辑结构和规范学术格式的论文：

论文标题：${paperTitle}
${selectedTopic?`论文主题：${selectedTopic}`:''}
写作模式：${writingMode === 'standard' ? '标准版' : '专业学术版'}（${modeDesc}）
篇幅长度：${lengthDesc}
${selectedLiteratureDetails.length>0?`参考文献：
${selectedLiteratureDetails.map((lit,i)=>`${i+1}. ${lit}`).join('\n')}`:''}

要求：
1. 论文结构严谨，包括摘要、引言、正文、结论和参考文献等部分
2. 内容具有学术性和专业性，逻辑清晰，论证充分
3. 格式规范，符合学术论文写作要求
4. 使用恰当的引用格式
5. 语言流畅，表达准确
6. 不要以markdown格式输出内容
7. 请通过联网搜索获取相关领域的最新信息、专业资料或权威数据作为内容生成的参考依据，以增强内容的准确性、时效性和可信度
8. 保持与参考网页元素在表达方式和内容深度上的一致性
9. 所有外部参考信息均需经过合理筛选和整合
10. 参考文献部分仅标注用户主动选择的文献资源，排除所有通过联网搜索获取的相关网页链接

请开始生成论文内容：`;
    
    // 更新按钮状态
    el.generateBtn.disabled=true;
    el.generateBtn.innerHTML='<div class="spinner"></div> 生成中...';
    
    // 清空编辑器内容
    el.editorTextarea.value='';
    
    try{
        // 调用DeepSeek模型API
        const response=await fetch('/api/generate',{
            method:'POST',
            headers:{
                'Content-Type':'application/json'
            },
            body:JSON.stringify({
                prompt,
                model:'deepseek-chat',
                stream:true,
                systemPrompt:'你是一个专业的学术论文写作助手，能够生成高质量的论文内容。'
            })
        });
        
        if(!response.ok){
            throw new Error('生成内容失败');
        }
        
        // 处理流式响应
        const reader=response.body.getReader();
        const decoder=new TextDecoder();
        let buffer='';
        
        while(true){
            const {done,value}=await reader.read();
            if(done)break;
            
            buffer+=decoder.decode(value,{stream:true});
            
            // 处理SSE格式的数据
            const lines=buffer.split('\n');
            buffer=lines.pop();
            
            for(const line of lines){
                if(line.startsWith('data:')){
                    const data=line.slice(5).trim();
                    if(data==='[DONE]')continue;
                    
                    try{
                        const parsed=JSON.parse(data);
                        const content=parsed.choices?.[0]?.delta?.content||'';
                        if(content){
                            el.editorTextarea.value+=content;
                            // 滚动到底部
                            el.editorTextarea.scrollTop=el.editorTextarea.scrollHeight;
                            // 更新字数统计
                            updateWordCount();
                        }
                    }catch(e){
                        console.error('解析SSE数据失败:',e);
                    }
                }
            }
        }
        
        // 生成完成
        alert('论文内容生成完成！');
    }catch(error){
        console.error('生成内容失败:',error);
        alert(`生成内容失败: ${error.message || '请检查网络连接或稍后重试'}`);
    }finally{
        // 恢复按钮状态
        el.generateBtn.disabled=false;
        el.generateBtn.innerHTML='生成内容';
    }
}
function attach(){if(el.profession)el.profession.addEventListener('change',function(){updateGenerateTopicsState();updateGenerateContentState();persist();});
if(el.keywords)el.keywords.addEventListener('input',function(){updateGenerateTopicsState();persist();});
el.modeRadios.forEach(r=>r.addEventListener('change',function(){updateGenerateContentState();persist();}));
if(el.lengthSel)el.lengthSel.addEventListener('change',function(){if(el.customWrap)el.customWrap.style.display=this.value==='custom'?'block':'none';updateGenerateContentState();persist();});
const ci=qs('#custom-length input');if(ci)ci.addEventListener('input',function(){updateGenerateContentState();persist();});
if(el.topicsBtn)el.topicsBtn.addEventListener('click',async function(){if(this.disabled)return;this.disabled=true;this.innerHTML='<div class="spinner"></div> 生成中...';try{const kw=el.keywords.value.trim();const prof=el.profession.value||'无';const out=await buildTopics(kw,prof);el.topicsBox.innerHTML='';out.split('\n').forEach(line=>{const d=document.createElement('div');d.className='generated-topic-item';d.textContent=line.replace(/^\d+\.\s*/,'').trim();if(d.textContent)el.topicsBox.appendChild(d);});el.topicsBox.scrollIntoView({behavior:'smooth'});persist();}catch(e){console.error('生成主题失败:',e);alert(`生成失败: ${e.message || '请检查网络连接或稍后重试'}`);}finally{this.disabled=false;this.innerHTML='生成主题';}});
if(el.clearBtn)el.clearBtn.addEventListener('click',function(){if(el.keywords)el.keywords.value='';if(el.topicsBox)el.topicsBox.innerHTML='';updateGenerateTopicsState();persist();});
    
    // 添加主题项点击事件监听器
    if(el.topicsBox)el.topicsBox.addEventListener('click',function(e){const target=e.target.closest('.generated-topic-item');if(target&&el.paperTitle){el.paperTitle.value=target.textContent.trim();persist();}});
    
    // 添加最近文献点击事件监听器
    if(el.recentBox)el.recentBox.addEventListener('click',function(e){const target=e.target.closest('.recent-item');if(target){const id=target.dataset.id;toggleLiteratureSelection(id);}});
    
    // 添加更多按钮点击事件监听器
    if(el.moreBtn)el.moreBtn.addEventListener('click',showLiteratureModal);
    
    // 添加弹窗关闭事件监听器
    if(el.modalClose)el.modalClose.addEventListener('click',hideLiteratureModal);
    if(el.modalCancel)el.modalCancel.addEventListener('click',hideLiteratureModal);
    
    // 添加弹窗确认事件监听器
    if(el.modalConfirm)el.modalConfirm.addEventListener('click',hideLiteratureModal);
    
    // 添加弹窗背景点击事件监听器，点击背景关闭弹窗
    if(el.modal)el.modal.addEventListener('click',function(e){if(e.target===el.modal){hideLiteratureModal();}});
    
    // 添加文献搜索事件监听器
    if(el.literatureSearchBtn)el.literatureSearchBtn.addEventListener('click',function(){const query=el.literatureSearchInput?.value||'';searchLiterature(query);});
    
    // 添加文献搜索输入框回车事件监听器
    if(el.literatureSearchInput)el.literatureSearchInput.addEventListener('keypress',function(e){if(e.key==='Enter'){const query=el.literatureSearchInput.value||'';searchLiterature(query);}});
    
    // 添加弹窗中文献点击事件监听器
    if(el.literatureList)el.literatureList.addEventListener('click',function(e){const target=e.target.closest('.literature-item');if(target){const id=target.dataset.id;toggleLiteratureSelection(id);updateModalLiteratureSelection();updateLiteratureSelectionUI();}});
    
    // 添加生成内容按钮点击事件监听器
    if(el.generateBtn)el.generateBtn.addEventListener('click',generateContent);
    
    // 添加编辑器字数统计事件监听器
    if(el.editorTextarea){
        el.editorTextarea.addEventListener('input',updateWordCount);
        // 初始化字数统计
        updateWordCount();
    }
}
function renderRecent(){try{const list=JSON.parse(localStorage.getItem('literature')||'[]').sort((a,b)=>new Date(b.uploadedAt)-new Date(a.uploadedAt)).slice(0,6);if(!el.recentBox)return;el.recentBox.innerHTML=list.length?list.map(i=>`<div class="recent-item" data-id="${i.id}" tabindex="0" aria-label="${i.title}"><div class="checkbox"></div><div class="item-content"><div class="item-title">${i.title}</div><div class="item-meta"><div>${(i.author||'未知作者')}</div><div>${i.year||''}</div></div></div></div>`).join(''):`<div class="recent-item">暂无最近上传</div>`;updateLiteratureSelectionUI();}catch(e){console.error('渲染最近文献失败:',e);}}
function nestInside(anchor,target){
 if(!anchor||!target)return;
 const prev=target.previousElementSibling;
 if(prev&&prev.style&&prev.style.pointerEvents==='none'&&prev.style.opacity==='0'){prev.remove();}
 target.style.cssText='';
 anchor.appendChild(target);
 function recalc(){
  const isMobile=window.matchMedia('(max-width: 768px)').matches;
  if(isMobile){target.style.width='100%';} else {target.style.width='';}
 }
 recalc();
 window.addEventListener('resize',recalc);
}
load();updateGenerateTopicsState();updateGenerateContentState();attach();renderRecent();persist();
const anchor=qs('#paper-profession')?qs('#paper-profession').closest('.setting-item'):null;
const target=qs('#paper-keywords')?qs('#paper-keywords').closest('.setting-item'):null;
nestInside(anchor,target);
});
