(function(){
var d=document,R=d.documentElement,$=function(s){return d.querySelector(s)},all=function(s){return [].slice.call(d.querySelectorAll(s))};
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(!calm)R.classList.add('move');
var c=$('.career'),A=all('.chs article'),B=all('.line button'),fill=$('.fill'),yr=$('.yr'),nav=$('.nav'),lite=all('.str,.short'),cur=-1;
// Each chapter's start and end on the line, as a share of Oct 2007 to today
var P=[[0,37.7],[37.7,51.1],[51.1,65],[67.5,75.8],[75.8,89.6],[89.6,100]];
function tick(){
  nav.classList.toggle('on',scrollY>40);
  nav.classList.toggle('lite',lite.some(function(s){var r=s.getBoundingClientRect();return r.height&&r.top<40&&r.bottom>40}));
  if(calm||!c.offsetHeight)return;
  var t=Math.max(0,Math.min(.9999,-c.getBoundingClientRect().top/(c.offsetHeight-innerHeight)))*6,i=Math.floor(t),p=P[i][0]+(P[i][1]-P[i][0])*(t-i);
  fill.style.setProperty('--p',p+'%');yr.textContent=Math.min(new Date().getFullYear(),Math.floor(2007.75+p/100*19.25));
  yr.style.setProperty('--x',p/100*(fill.parentNode.offsetWidth-yr.offsetWidth));
  if(i!=cur){cur=i;A.forEach(function(a,k){a.className=k==i?'on':k<i?'past':''});B.forEach(function(b,k){k==i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')})}
}
var q;function ask(){if(!q)q=requestAnimationFrame(function(){q=0;tick()})}
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
B.forEach(function(b,i){b.onclick=function(){scrollTo({top:c.offsetTop+(c.offsetHeight-innerHeight)*(i+.5)/6,behavior:calm?'auto':'smooth'})}});
var V=all('[data-v]');
function view(v,go){var s=v=='short';$('#short').hidden=!s;$('.full').hidden=s;V.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.v==v)});history.replaceState(null,'',s?'#short':location.pathname);tick();if(go){var e=s?$('#short'):c;e.scrollIntoView();if(s)e.focus({preventScroll:true})}}
V.forEach(function(b){b.onclick=function(){view(b.dataset.v,true)}});
all('.nav nav a[href^="#"]').forEach(function(a){a.addEventListener('click',function(){if($('.full').hidden)view('full')})});
if(location.hash=='#short')view('short',true);tick();
})();
