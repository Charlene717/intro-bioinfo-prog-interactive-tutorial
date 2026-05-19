(function(){
  const SK='introprog_lang';
  let lang=localStorage.getItem(SK)||'en';

  function apply(l){
    lang=l; localStorage.setItem(SK,l);
    document.documentElement.lang=l==='zh'?'zh-Hant':'en';
    document.querySelectorAll('[data-lang]').forEach(el=>{
      el.style.display=el.dataset.lang===l?'':'none';
    });
    document.querySelectorAll('[data-zh][data-en]').forEach(el=>{
      el.textContent=el.dataset[l];
    });
    const btn=document.getElementById('langToggle');
    if(btn) btn.textContent=l==='zh'?'EN':'中文';
    document.dispatchEvent(new CustomEvent('langchange',{detail:{lang:l}}));
  }

  function toggle(){ apply(lang==='zh'?'en':'zh'); }
  function get(){ return lang; }

  document.addEventListener('DOMContentLoaded',()=>{
    const nav=document.querySelector('.top-nav-inner');
    if(nav && !document.getElementById('langToggle')){
      const btn=document.createElement('button');
      btn.id='langToggle'; btn.className='lang-toggle';
      btn.textContent=lang==='zh'?'EN':'中文';
      btn.onclick=toggle; nav.appendChild(btn);
    }
    apply(lang);
    // Reading progress bar
    const bar=document.getElementById('progressBar');
    if(bar){
      window.addEventListener('scroll',()=>{
        const h=document.documentElement;
        const pct=h.scrollTop/(h.scrollHeight-h.clientHeight)*100;
        bar.style.width=Math.min(100,Math.max(0,pct))+'%';
      });
    }
    // Code tab clicks
    document.querySelectorAll('.code-tabs').forEach(tabs=>{
      const btns=tabs.querySelectorAll('.code-tab-btn');
      const contents=tabs.querySelectorAll('.code-tab-content');
      btns.forEach((b,i)=>b.addEventListener('click',()=>{
        btns.forEach(x=>x.classList.remove('active'));
        contents.forEach(x=>x.classList.remove('active'));
        b.classList.add('active'); contents[i].classList.add('active');
      }));
    });
    // Accordions
    document.querySelectorAll('.accordion-btn').forEach(btn=>{
      btn.addEventListener('click',()=>{
        btn.classList.toggle('open');
        const body=btn.nextElementSibling;
        if(body && body.classList.contains('accordion-body')) body.classList.toggle('open');
      });
    });
    // Inline quiz feedback
    document.querySelectorAll('.quiz-q').forEach(q=>{
      const opts=q.querySelectorAll('.quiz-opt');
      const fb=q.querySelector('.quiz-feedback');
      opts.forEach(o=>{
        o.addEventListener('click',()=>{
          if(q.dataset.answered)return;
          q.dataset.answered='1';
          const correct=o.dataset.correct==='1';
          o.classList.add(correct?'correct':'wrong');
          if(!correct){
            opts.forEach(x=>{if(x.dataset.correct==='1')x.classList.add('correct');});
          }
          if(fb){fb.classList.add('show'); fb.classList.add(correct?'correct-fb':'wrong-fb');}
        });
      });
    });
  });

  window.I18n={apply,toggle,get};
})();
