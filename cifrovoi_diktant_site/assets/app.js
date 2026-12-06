
document.addEventListener('DOMContentLoaded',()=>{
 const btn=document.getElementById('menuBtn'), nav=document.getElementById('navLinks');
 if(btn&&nav) btn.addEventListener('click',()=>nav.classList.toggle('open'));
});
