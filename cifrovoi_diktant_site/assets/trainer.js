
(()=> {
 const $=id=>document.getElementById(id);
 if(!$('trainerApp')) return;
 const letters=['А','Б','В','Г'];
 const STORAGE_KEY='cifrovoi_diktant_attempts_v1';
 let order=[], index=0, score=0, correct=0, streak=0, bestStreak=0, locked=false, pauseTimer=null;
 let child={surname:'',name:''}, saved=false;
 const total=window.SCENARIOS.length;
 function getAttempts(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')}catch(e){return []}}
 function saveAttempt(){
   if(saved)return;
   const attempts=getAttempts();
   const record={
     id:(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),
     surname:child.surname,name:child.name,
     score, maxScore:total*10, correct,total,
     accuracy:Math.round(correct/total*100), bestStreak,
     date:new Date().toISOString()
   };
   attempts.push(record);
   localStorage.setItem(STORAGE_KEY,JSON.stringify(attempts));
   saved=true;
 }
 function shuffle(){order=Array.from({length:total},(_,i)=>i); for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}}
 function render(){
   clearInterval(pauseTimer); locked=false;
   $('result').classList.add('hidden');$('gameCard').classList.remove('hidden');
   $('currentNum').textContent=`${index+1} / ${total}`;$('score').textContent=score;$('streak').textContent=streak;
   $('progressBar').style.width=`${index/total*100}%`;
   const s=window.SCENARIOS[order[index]];
   $('category').textContent=s.category;$('tag').textContent=s.tag;$('scenarioTitle').textContent=s.title;
   $('story').textContent=s.story;$('question').textContent=s.question;
   $('answers').innerHTML='';$('answers').classList.add('hidden');$('feedback').classList.add('hidden');
   $('nextBtn').classList.add('hidden');$('pauseBox').classList.remove('hidden');
   $('hintText').textContent='Выбери самый безопасный вариант.';
   let seconds=3;$('countdown').textContent=seconds;$('pauseText').textContent='Пауза перед ответом — внимательно прочитай ситуацию';
   pauseTimer=setInterval(()=>{
     seconds--; $('countdown').textContent=seconds;
     if(seconds<=0){clearInterval(pauseTimer);$('pauseBox').classList.add('hidden');showAnswers(s);}
   },1000);
 }
 function showAnswers(s){
   const box=$('answers');box.innerHTML='';
   s.answers.forEach((answer,i)=>{
     const b=document.createElement('button');b.type='button';b.className='answer';
     const letter=document.createElement('span');letter.className='letter';letter.textContent=letters[i];
     const txt=document.createElement('span');txt.textContent=answer;
     b.append(letter,txt);b.addEventListener('click',()=>choose(i,s));box.appendChild(b);
   });
   box.classList.remove('hidden');
 }
 function choose(choice,s){
   if(locked)return;locked=true;
   const buttons=[...$('answers').querySelectorAll('button')];
   buttons.forEach((b,i)=>{b.disabled=true;if(i===s.correct)b.classList.add('correct');if(i===choice&&choice!==s.correct)b.classList.add('wrong');});
   const ok=choice===s.correct;
   if(ok){correct++;streak++;bestStreak=Math.max(bestStreak,streak);score+=10;}
   else streak=0;
   $('score').textContent=score;$('streak').textContent=streak;
   const fb=$('feedback');fb.className='feedback'+(ok?'':' bad');
   const title=document.createElement('strong');title.textContent=ok?'✓ Отлично! +10 баллов':'↗ Есть над чем подумать';
   const p=document.createElement('div');p.textContent=s.explain;fb.replaceChildren(title,p);fb.classList.remove('hidden');
   $('hintText').textContent=ok?'+10 баллов за верное решение. Продолжай!':'Ошибка — это тоже опыт. Главное запомнить правило.';
   $('nextBtn').textContent=index===total-1?'Посмотреть результат →':'Следующая ситуация →';
   $('nextBtn').classList.remove('hidden');
   $('progressBar').style.width=`${(index+1)/total*100}%`;
 }
 function finish(){
   saveAttempt();
   $('gameCard').classList.add('hidden');$('result').classList.remove('hidden');
   $('finalScore').textContent=score;$('scoreRing').style.setProperty('--score',`${score/200*100}%`);
   $('correctCount').textContent=`${correct} / ${total}`;$('accuracy').textContent=`${Math.round(correct/total*100)}%`;$('bestStreak').textContent=bestStreak;
   $('resultTitle').textContent=correct>=18?'Цифровой супергерой!':correct>=14?'Классный результат!':correct>=10?'Хорошее начало!':'Тренировка продолжается!';
   $('resultText').textContent=`${child.name} ${child.surname}, результат сохранён: ${score} из 200 баллов. `+(correct>=18?'Ты отлично замечаешь опасные ситуации. Продолжай применять правило паузы в реальной жизни.':correct>=14?'Ты уже умеешь распознавать многие ловушки. Повтори объяснения и закрепи навыки.':'Теперь ты знаешь, на что обращать внимание. Попробуй ещё раз и потренируй безопасные решения.');
   const ach=$('achievement');ach.innerHTML='';
   const badges=[];if(correct===total)badges.push('🏆 Безошибочная миссия');if(bestStreak>=5)badges.push('🔥 Серия из пяти');if(correct>=14)badges.push('🛡️ Защитник сети');
   if(!badges.length)badges.push('🌱 Первый шаг к цифровой безопасности');
   badges.forEach(t=>{const span=document.createElement('span');span.className='achievement';span.textContent=t;ach.appendChild(span);});
   $('progressBar').style.width='100%';
 }
 $('childForm').addEventListener('submit',e=>{
   e.preventDefault();
   const surname=$('childSurname').value.trim().replace(/\s+/g,' ');
   const name=$('childName').value.trim().replace(/\s+/g,' ');
   if(!surname||!name||!$('adultConfirm').checked)return;
   child={surname,name};
   $('startScreen').classList.add('hidden');$('activeGame').classList.remove('hidden');
   start();
 });
 $('nextBtn').addEventListener('click',()=>{if(!locked)return;if(index<total-1){index++;render();}else finish();});
 $('restartBtn').addEventListener('click',()=>{
   $('result').classList.add('hidden');$('activeGame').classList.add('hidden');$('startScreen').classList.remove('hidden');
   $('childSurname').value=child.surname;$('childName').value=child.name;$('adultConfirm').checked=false;
 });
 function start(){clearInterval(pauseTimer);saved=false;shuffle();index=0;score=0;correct=0;streak=0;bestStreak=0;render();}
})();
