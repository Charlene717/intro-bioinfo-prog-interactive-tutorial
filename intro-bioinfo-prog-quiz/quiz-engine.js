// ===== quiz-engine.js =====
// Storage keys (intro-bioinfo-prog quiz scope, kept independent of the DS Foundations quiz)
const SK={
  profiles: 'introprogquiz_profiles_v1',
  active:   'introprogquiz_active_v1',
  progress: p => `introprogquiz_progress_v1_${p}`,
  wrong:    p => `introprogquiz_wrong_v1_${p}`,
  marks:    p => `introprogquiz_marks_v1_${p}`,
  shuffle:  p => `introprogquiz_shuffle_v1_${p}`,
  exam:     p => `introprogquiz_exam_v1_${p}`,
  lang:     'introprogquiz_lang'
};

// Chapter list (bilingual)
const CHAPTERS=[
 {id:1, zh:'為什麼生物學家需要寫程式', en:'Why Biologists Need to Code'},
 {id:2, zh:'開發環境建置', en:'Environment Setup'},
 {id:3, zh:'Python 基礎語法', en:'Python Basics'},
 {id:4, zh:'R 基礎與 tidyverse', en:'R Basics & tidyverse'},
 {id:5, zh:'資料結構', en:'Data Structures'},
 {id:6, zh:'生物資料格式', en:'Biological File Formats'},
 {id:7, zh:'正則表達式與文字處理', en:'Regex & Text Processing'},
 {id:8, zh:'Biopython 與 Bioconductor', en:'Biopython & Bioconductor'},
 {id:9, zh:'Linux 與 Bash', en:'Linux & Bash'},
 {id:10,zh:'套件管理', en:'Package Management'},
 {id:11,zh:'Git 與版本控制', en:'Git & Version Control'},
 {id:12,zh:'工作流引擎入門', en:'Workflow Engines Intro'},
 {id:13,zh:'pandas 與 dplyr', en:'pandas & dplyr'},
 {id:14,zh:'資料清理與整理', en:'Data Cleaning & Tidying'},
 {id:15,zh:'SQL 與生物資料庫', en:'SQL & Bio Databases'},
 {id:16,zh:'探索性資料分析', en:'Exploratory Data Analysis'},
 {id:17,zh:'視覺化基礎', en:'Visualization Basics'},
 {id:18,zh:'互動式視覺化', en:'Interactive Visualization'},
 {id:19,zh:'統計檢定入門', en:'Hypothesis Testing'},
 {id:20,zh:'線性與廣義線性模型', en:'Linear & GLM'},
 {id:21,zh:'向量化與效能', en:'Vectorization & Performance'},
 {id:22,zh:'機器學習入門', en:'Intro to ML'},
 {id:23,zh:'容器與雲端入門', en:'Containers & Cloud'},
 {id:24,zh:'可重現的研究專案', en:'Reproducible Projects'},
];

// State
let activeProfile=null;
let currentQs=[]; let currentIdx=0; let answers={}; let curMode='';

function getLang(){return localStorage.getItem('introprog_lang')||localStorage.getItem('introprogquiz_lang')||'en';}

// ===== Profile management =====
function getProfiles(){return JSON.parse(localStorage.getItem(SK.profiles)||'["default"]');}
function saveProfiles(p){localStorage.setItem(SK.profiles,JSON.stringify(p));}
function getActive(){return localStorage.getItem(SK.active)||getProfiles()[0]||'default';}
function setActive(p){localStorage.setItem(SK.active,p);activeProfile=p;}

function renderProfileSelect(){
  const sel=document.getElementById('profileSel'); sel.innerHTML='';
  getProfiles().forEach(p=>{const o=document.createElement('option');o.value=p;o.textContent=p;if(p===activeProfile)o.selected=true;sel.appendChild(o);});
  sel.onchange=()=>{setActive(sel.value);renderProgress();renderChapterGrid();};
}
function addProfile(){
  const n=document.getElementById('newProfileName').value.trim();
  if(!n)return;
  const ps=getProfiles(); if(ps.includes(n)){alert(getLang()==='zh'?'已存在':'Profile exists');return;}
  ps.push(n); saveProfiles(ps); setActive(n);
  document.getElementById('newProfileName').value='';
  renderProfileSelect(); renderProgress(); renderChapterGrid();
}
function deleteProfile(){
  const ps=getProfiles(); if(ps.length<=1){alert(getLang()==='zh'?'至少需保留一個':'Need at least one');return;}
  if(!confirm((getLang()==='zh'?'確定要刪除 ':'Delete ')+activeProfile+(getLang()==='zh'?' 嗎？':'?')))return;
  localStorage.removeItem(SK.progress(activeProfile));
  localStorage.removeItem(SK.wrong(activeProfile));
  localStorage.removeItem(SK.marks(activeProfile));
  localStorage.removeItem(SK.shuffle(activeProfile));
  localStorage.removeItem(SK.exam(activeProfile));
  const i=ps.indexOf(activeProfile); ps.splice(i,1);
  saveProfiles(ps); setActive(ps[0]);
  renderProfileSelect(); renderProgress(); renderChapterGrid();
}

// ===== Progress storage =====
function getProgress(){return JSON.parse(localStorage.getItem(SK.progress(activeProfile))||'{}');}
function saveProgress(o){localStorage.setItem(SK.progress(activeProfile),JSON.stringify(o));}
function getWrong(){return JSON.parse(localStorage.getItem(SK.wrong(activeProfile))||'[]');}
function saveWrong(o){localStorage.setItem(SK.wrong(activeProfile),JSON.stringify(o));}

function recordAnswer(qid,correct){
  const p=getProgress(); p[qid]={correct,ts:Date.now()}; saveProgress(p);
  const wr=getWrong();
  if(!correct){if(!wr.includes(qid))wr.push(qid);}
  else{const i=wr.indexOf(qid); if(i!==-1)wr.splice(i,1);}
  saveWrong(wr);
}

// ===== Render home =====
function renderProgress(){
  const p=getProgress(); const total=QUESTIONS.length;
  const correctCount=Object.values(p).filter(x=>x.correct).length;
  const attemptedCount=Object.keys(p).length;
  const pct=Math.round(correctCount/total*100);
  document.getElementById('totalProgressBar').style.width=pct+'%';
  const L=getLang();
  document.getElementById('totalProgressLabel').textContent=
    (L==='zh'?`已答對 ${correctCount} / ${total}（${pct}%），已嘗試 ${attemptedCount}，錯題 ${getWrong().length}`
            :`Correct ${correctCount} / ${total} (${pct}%), attempted ${attemptedCount}, wrong list ${getWrong().length}`);
}
function renderChapterGrid(){
  const grid=document.getElementById('chapterGrid'); grid.innerHTML='';
  const prog=getProgress(); const L=getLang();
  CHAPTERS.forEach(ch=>{
    const qs=QUESTIONS.filter(q=>q.ch===ch.id);
    const done=qs.filter(q=>prog[q.id]&&prog[q.id].correct).length;
    const b=document.createElement('button'); b.className='chapter-btn';
    b.innerHTML=`Ch ${ch.id} · ${L==='zh'?ch.zh:ch.en}<span class="ch-progress">${done}/${qs.length}</span>`;
    b.onclick=()=>startChapter(ch.id);
    grid.appendChild(b);
  });
}

// ===== Mode entry =====
function startMode(mode){
  if(mode==='random20'){startQuiz(shuffle(QUESTIONS.slice()).slice(0,20), getLang()==='zh'?'隨機 20 題':'Random 20');}
  else if(mode==='wrong'){
    const ids=getWrong(); if(ids.length===0){alert(getLang()==='zh'?'目前沒有錯題！':'No wrong answers yet!');return;}
    startQuiz(ids.map(id=>QUESTIONS.find(q=>q.id===id)).filter(Boolean), getLang()==='zh'?'錯題複習':'Wrong-answer review');
  }
  else if(mode==='full'){startQuiz(QUESTIONS.slice(), getLang()==='zh'?'完整模擬考 · 240':'Full exam · 240');}
  else if(mode==='chapter'){alert(getLang()==='zh'?'請從下方章節網格選擇單章':'Click a chapter card below');}
}
function startChapter(ch){
  const qs=QUESTIONS.filter(q=>q.ch===ch); const c=CHAPTERS.find(x=>x.id===ch);
  startQuiz(qs.slice(), (getLang()==='zh'?'Ch '+ch+' · '+c.zh:'Ch '+ch+' · '+c.en));
}

function startQuiz(qs,label){
  currentQs=qs; currentIdx=0; answers={}; curMode=label;
  document.getElementById('homeView').classList.add('hidden');
  document.getElementById('resultView').classList.add('hidden');
  document.getElementById('quizView').classList.remove('hidden');
  document.getElementById('quizModeLabel').textContent=label+' ('+qs.length+')';
  renderQ();
}

// ===== Render question =====
function renderQ(){
  const q=currentQs[currentIdx]; const L=getLang();
  const cont=document.getElementById('questionContainer');
  const tagClass={single:'tag-single',multi:'tag-multi',tf:'tag-tf'}[q.type]||'tag-single';
  const tagLabel={single:L==='zh'?'單選':'Single',multi:L==='zh'?'多選':'Multi',tf:L==='zh'?'是非':'T/F'}[q.type];
  let optHTML='';
  q.opts.forEach((o,i)=>{
    const input = q.type==='multi'?'checkbox':'radio';
    optHTML += `<label class="option-row" data-idx="${i}">
      <input type="${input}" name="opt" value="${i}">
      <span>${L==='zh'?o.zh:o.en}</span></label>`;
  });
  cont.innerHTML=`<div class="question-card">
    <div class="q-num">Q ${currentIdx+1} / ${currentQs.length} · Ch ${q.ch}</div>
    <div class="q-text"><span class="tag-q ${tagClass}">${tagLabel}</span>${L==='zh'?q.zh:q.en}</div>
    <div class="options-list">${optHTML}</div>
    <div class="explain" id="qExplain"></div>
  </div>`;
  // Pre-fill if previously answered (this session)
  const prev=answers[q.id];
  if(prev){applyAnswerVisuals(q,prev.picks,prev.correct);}
  else{
    document.getElementById('btnSubmit').disabled=false;
    document.getElementById('btnSubmit').classList.remove('hidden');
    document.querySelectorAll('.option-row input').forEach(el=>el.addEventListener('change',()=>document.getElementById('btnSubmit').disabled=false));
  }
  document.getElementById('btnPrev').disabled=currentIdx===0;
  // Allow Next to advance to results from the last Q
  document.getElementById('btnNext').disabled=false;
  const pct=Math.round((currentIdx+1)/currentQs.length*100);
  document.getElementById('quizProgressBar').style.width=pct+'%';
  document.getElementById('quizProgressLabel').textContent=(L==='zh'?'進度：':'Progress: ')+(currentIdx+1)+' / '+currentQs.length;
}

function applyAnswerVisuals(q,picks,ok){
  const ansSet=new Set(q.ans);
  document.querySelectorAll('.option-row').forEach(row=>{
    const i=+row.dataset.idx;
    const isAns=ansSet.has(i), wasPicked=picks.includes(i);
    if(isAns) row.classList.add('correct');
    if(wasPicked && !isAns) row.classList.add('wrong');
    row.querySelector('input').checked=wasPicked;
    row.style.pointerEvents='none';
  });
  const ex=document.getElementById('qExplain');
  const L=getLang();
  ex.className='explain show '+(ok?'correct-fb':'wrong-fb');
  ex.innerHTML=(ok?'✅ ':'❌ ')+(L==='zh'?q.exp_zh:q.exp_en);
  document.getElementById('btnSubmit').disabled=true;
}

function submitQ(){
  const q=currentQs[currentIdx];
  const picks=[...document.querySelectorAll('.option-row input:checked')].map(x=>+x.value);
  if(picks.length===0)return;
  const ansSet=new Set(q.ans); const pickSet=new Set(picks);
  let ok=false;
  if(q.type==='multi'){ok = ansSet.size===pickSet.size && [...ansSet].every(x=>pickSet.has(x));}
  else{ok = picks.length===1 && ansSet.has(picks[0]);}
  answers[q.id]={picks,correct:ok};
  recordAnswer(q.id,ok);
  applyAnswerVisuals(q,picks,ok);
}

function prevQ(){if(currentIdx>0){currentIdx--;renderQ();}}
function nextQ(){
  if(currentIdx<currentQs.length-1){currentIdx++;renderQ();}
  else{showResult();}
}

function showResult(){
  document.getElementById('quizView').classList.add('hidden');
  document.getElementById('resultView').classList.remove('hidden');
  const total=currentQs.length;
  const correct=Object.values(answers).filter(a=>a.correct).length;
  const pct=total>0?Math.round(correct/total*100):0;
  const L=getLang();
  document.getElementById('finalScore').textContent=correct+' / '+total+'  ('+pct+'%)';
  document.getElementById('finalSummary').textContent=(L==='zh'?'模式：':'Mode: ')+curMode+(L==='zh'?'　錯題已自動加入錯題列表':'　Wrong items auto-added to wrong-list');
  // per-chapter breakdown
  const byCh={};
  currentQs.forEach((q,i)=>{const c=q.ch;if(!byCh[c])byCh[c]={c:0,t:0};byCh[c].t++;if(answers[q.id]&&answers[q.id].correct)byCh[c].c++;});
  let html='<div style="background:var(--c-surface);border:1px solid var(--c-border-light);border-radius:14px;padding:24px;"><h3 style="font-family:var(--font-display);margin-bottom:14px;">'+(L==='zh'?'分章節成績':'Per-chapter score')+'</h3>';
  Object.keys(byCh).sort((a,b)=>+a-+b).forEach(c=>{
    const ch=CHAPTERS.find(x=>x.id===+c); const r=byCh[c];
    html+='<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--c-border-light);"><span>Ch '+c+' · '+(L==='zh'?ch.zh:ch.en)+'</span><strong>'+r.c+' / '+r.t+'</strong></div>';
  });
  html+='</div>';
  // wrong-answer review
  const wrongs=currentQs.filter(q=>answers[q.id]&&!answers[q.id].correct);
  if(wrongs.length){
    html+='<div style="background:var(--c-surface);border:1px solid var(--c-border-light);border-radius:14px;padding:24px;margin-top:14px;"><h3 style="font-family:var(--font-display);margin-bottom:14px;color:#dc2626">'+(L==='zh'?'錯題回顧':'Wrong answers review')+'</h3>';
    wrongs.forEach(q=>{
      const correctTexts=q.ans.map(i=>L==='zh'?q.opts[i].zh:q.opts[i].en).join(' / ');
      html+='<div style="padding:10px 0;border-bottom:1px solid var(--c-border-light);"><div style="font-weight:600;margin-bottom:4px;">Ch '+q.ch+' · '+(L==='zh'?q.zh:q.en)+'</div><div style="color:#059669;font-size:.88rem;"><strong>'+(L==='zh'?'正解：':'Answer: ')+'</strong>'+correctTexts+'</div><div style="font-size:.86rem;color:var(--c-ink-light);margin-top:4px;">'+(L==='zh'?q.exp_zh:q.exp_en)+'</div></div>';
    });
    html+='</div>';
  }
  document.getElementById('resultDetail').innerHTML=html;
}

function restartQuiz(){
  currentIdx=0; answers={};
  document.getElementById('resultView').classList.add('hidden');
  document.getElementById('quizView').classList.remove('hidden');
  renderQ();
}
function backHome(){
  document.getElementById('quizView').classList.add('hidden');
  document.getElementById('resultView').classList.add('hidden');
  document.getElementById('homeView').classList.remove('hidden');
  renderProgress(); renderChapterGrid();
}

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

// ===== Export =====
function _exportPayload(){
  return {
    kind:'intro-bioinfo-prog-quiz-export',
    profile:activeProfile,
    exported_at:new Date().toISOString(),
    total_questions:QUESTIONS.length,
    progress:getProgress(),
    wrong:getWrong()
  };
}
function _download(name,content,mime){
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportJSON(){
  _download(`intro-bioinfo-prog-quiz_${activeProfile}_${Date.now()}.json`, JSON.stringify(_exportPayload(),null,2), 'application/json');
}
function exportHTML(){
  const p=_exportPayload(); const L=getLang();
  const correctCount=Object.values(p.progress).filter(x=>x.correct).length;
  let rows='';
  CHAPTERS.forEach(ch=>{
    const qs=QUESTIONS.filter(q=>q.ch===ch.id);
    const done=qs.filter(q=>p.progress[q.id]&&p.progress[q.id].correct).length;
    rows+=`<tr><td>Ch ${ch.id}</td><td>${ch.zh} / ${ch.en}</td><td>${done} / ${qs.length}</td></tr>`;
  });
  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Quiz export — ${p.profile}</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:20px;color:#222}
h1{color:#0e7490}table{width:100%;border-collapse:collapse;margin-top:20px}
th,td{padding:8px 10px;border-bottom:1px solid #ddd;text-align:left}
th{background:#f3f4f6}</style></head><body>
<h1>Intro Bioinfo Programming &amp; Data Analysis · Quiz Report</h1>
<p><strong>Profile:</strong> ${p.profile}<br><strong>Exported:</strong> ${p.exported_at}</p>
<p><strong>Score:</strong> ${correctCount} / ${p.total_questions} correct · ${p.wrong.length} on wrong list</p>
<table><thead><tr><th>Chapter</th><th>Title</th><th>Correct</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`;
  _download(`intro-bioinfo-prog-quiz_${activeProfile}_${Date.now()}.html`, html, 'text/html');
}

// ===== Keyboard shortcuts =====
document.addEventListener('keydown',(e)=>{
  if(document.getElementById('quizView').classList.contains('hidden')) return;
  if(e.target.tagName==='INPUT' && e.target.type==='text') return;
  const q=currentQs[currentIdx]; if(!q) return;
  if(e.key==='ArrowLeft'){prevQ(); e.preventDefault();}
  else if(e.key==='ArrowRight'){nextQ(); e.preventDefault();}
  else if(e.key==='Enter'){submitQ(); e.preventDefault();}
  else if(['1','2','3','4'].includes(e.key)){
    const idx=+e.key-1;
    const inputs=document.querySelectorAll('.option-row input');
    if(idx<inputs.length){
      if(q.type==='multi'){inputs[idx].checked=!inputs[idx].checked;}
      else{inputs.forEach(x=>x.checked=false); inputs[idx].checked=true;}
      e.preventDefault();
    }
  }
  else if((e.key==='t'||e.key==='T') && q.type==='tf'){
    const inputs=document.querySelectorAll('.option-row input');
    inputs.forEach(x=>x.checked=false); if(inputs[0]) inputs[0].checked=true; e.preventDefault();
  }
  else if((e.key==='f'||e.key==='F') && q.type==='tf'){
    const inputs=document.querySelectorAll('.option-row input');
    inputs.forEach(x=>x.checked=false); if(inputs[1]) inputs[1].checked=true; e.preventDefault();
  }
});

// === init ===
document.addEventListener('DOMContentLoaded',()=>{
  const ps=getProfiles(); if(ps.length===0){ps.push('default');saveProfiles(ps);}
  activeProfile=getActive();
  if(!ps.includes(activeProfile)){activeProfile=ps[0]; setActive(activeProfile);}
  renderProfileSelect(); renderProgress(); renderChapterGrid();
  document.addEventListener('langchange',()=>{
    renderProgress();
    renderChapterGrid();
    if(!document.getElementById('quizView').classList.contains('hidden'))renderQ();
    if(!document.getElementById('resultView').classList.contains('hidden'))showResult();
  });
});
