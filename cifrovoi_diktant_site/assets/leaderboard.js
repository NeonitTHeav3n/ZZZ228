
(()=> {
 const KEY='cifrovoi_diktant_attempts_v1';
let serverCache=null;
 const $=id=>document.getElementById(id);
 const get=()=>{if(serverCache)return serverCache;try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}};
 const tier=s=>s>=180?['S','tier-s']:s>=150?['A','tier-a']:s>=100?['B','tier-b']:['C','tier-c'];
 let rows=[];
 function dateLabel(iso){const d=new Date(iso);return Number.isNaN(d.getTime())?'—':d.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}
 function render(){
   const all=get().filter(x=>x&&typeof x.surname==='string'&&typeof x.name==='string');
   all.sort((a,b)=>(b.score-a.score)||(b.accuracy-a.accuracy)||(new Date(b.date)-new Date(a.date)));
   rows=all;
   const query=($('searchResults').value||'').trim().toLocaleLowerCase('ru-RU');
   const filtered=all.filter(x=>(x.name+' '+x.surname).toLocaleLowerCase('ru-RU').includes(query));
   $('attemptTotal').textContent=all.length;
   $('childTotal').textContent=new Set(all.map(x=>(x.surname+' '+x.name).toLocaleLowerCase('ru-RU'))).size;
   $('topScore').textContent=all.length?Math.max(...all.map(x=>Number(x.score)||0)):'—';
   const tbody=$('leaderRows');tbody.replaceChildren();
   filtered.forEach((r)=>{
     const rank=all.indexOf(r)+1, tr=document.createElement('tr');
     const vals=[String(rank),((r.avatar?r.avatar+' ':'')+(r.surname?r.surname+' ':'')+r.name).trim()];
     vals.forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===0)td.className='rank-cell';if(i===1)td.className='name-cell';tr.appendChild(td);});
     const [t,cls]=tier(Number(r.score)||0);const tierTd=document.createElement('td');const span=document.createElement('span');span.className='tier '+cls;span.textContent=t;tierTd.appendChild(span);tr.appendChild(tierTd);
     [String(r.score)+' / '+String(r.maxScore||200),String(r.correct)+' / '+String(r.total||20),String(r.accuracy)+'%',String(r.bestStreak),dateLabel(r.date)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td);});
     tbody.appendChild(tr);
   });
   $('emptyResults').classList.toggle('hidden',filtered.length>0);
   $('emptyResults').querySelector('h3').textContent=all.length?'Ничего не найдено':'Пока нет завершённых прохождений';
   $('emptyResults').querySelector('p').textContent=all.length?'Попробуй изменить поисковый запрос.':'Пройди тренажёр — и результат появится здесь автоматически.';
   $('emptyResults').querySelector('a').classList.toggle('hidden',all.length>0);
   document.querySelector('.table-wrap').classList.toggle('has-data',filtered.length>0);
   document.querySelector('.leader-table').classList.toggle('hidden',filtered.length===0);
 }
 $('searchResults').addEventListener('input',render);
 $('refreshBtn').addEventListener('click',render);
 $('exportBtn').addEventListener('click',()=>{
   const all=get().sort((a,b)=>(b.score-a.score)||(b.accuracy-a.accuracy)||(new Date(b.date)-new Date(a.date)));
   const header=['Место','Фамилия','Имя','Баллы','Максимум','Правильных ответов','Всего вопросов','Точность','Лучшая серия','Дата'];
   const lines=[header,...all.map((r,i)=>[i+1,r.surname,r.name,r.score,r.maxScore,r.correct,r.total,r.accuracy+'%',r.bestStreak,dateLabel(r.date)])];
   const csv='\uFEFF'+lines.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
   const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
   const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='rezultaty_cifrovoi_diktant.csv';a.click();URL.revokeObjectURL(url);
 });
 $('clearBtn').addEventListener('click',()=>{
   if(!get().length){alert('Список уже пуст.');return;}
   if(confirm('Удалить все сохранённые результаты с этого устройства? Это действие нельзя отменить.')){
     localStorage.removeItem(KEY);serverCache=null;render();
   }
 });
 fetch('/api/leaderboard').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.rows&&j.rows.length)serverCache=j.rows.map(r=>({surname:'',name:r.name,avatar:r.avatar||'',score:r.score,maxScore:r.maxScore,correct:r.correct,total:r.total,accuracy:r.accuracy,bestStreak:r.bestStreak,date:r.date}));}).catch(()=>{}).finally(()=>render());

})();
