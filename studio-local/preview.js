const reduce=matchMedia('(prefers-reduced-motion: reduce)');
for(const box of document.querySelectorAll('.slides-wrapper')){
 let n=0;
 box.tabIndex=0;box.setAttribute('role','button');box.setAttribute('aria-label','Next photograph');
 box.onclick=()=>{box.children[n].className='slide hide';n=(n+1)%box.children.length;box.children[n].className='slide show';box.closest('.image2')?.querySelectorAll('.credits p').forEach((credit,i)=>{credit.hidden=i!==Number(n!==0)})};
 box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box.click()}};
}
const header=document.querySelector('.portfolio-header');
const toggle=header.querySelector('button');
function showMenu(open){
 header.classList.toggle('open',open);
 toggle.setAttribute('aria-expanded',String(open));
 toggle.textContent=open?'Close':'Menu';
}
toggle.onclick=()=>showMenu(!header.classList.contains('open'));
header.querySelector('.mobile-home').onclick=()=>showMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){showMenu(false);toggle.focus()}});
document.addEventListener('click',e=>{if(!header.contains(e.target))showMenu(false)});
