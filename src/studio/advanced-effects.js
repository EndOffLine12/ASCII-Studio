function proLocale(){
 for(const o of P.querySelectorAll('option'))o.textContent=english?o.dataset.en:o.dataset.pl;
 drawSpeed();
}
const schemes={neb:['#447aff','#c07aff','#ff9fb9'],ice:['#1534af','#4dffff','#ffffff'],fire:['#db164b','#ff912e','#fff590'],lime:['#5b43ef','#38e6c6','#baff71']};
let colors=[];
function gradient(activate=true){
 const hex=[0,1,2].map(i=>$('color'+i).value);colors=hex.map(h=>h.slice(1).match(/../g).map(k=>parseInt(k,16)));
 $('spectrum').style.background='linear-gradient(90deg,'+hex[0]+','+hex[1]+' '+val('middle')+'%,'+hex[2]+')';
 if(activate)$('mode').selectedIndex=5;update();
}
$('scheme').onchange=()=>schemes[$('scheme').value].forEach((v,i)=>{$('color'+i).value=v;gradient()});
$('reverseGrad').onclick=()=>{const c=$('color0').value;$('color0').value=$('color2').value;$('color2').value=c;$('middle').value=100-val('middle');gradient();refreshFields()};
$('applyGrad').onclick=()=>gradient();$('original').onclick=()=>{$('mode').selectedIndex=0;update()};
function refreshFields(){for(const r of P.querySelectorAll('[type=range]')){$(r.id+'Val').value=r.value;r.style.setProperty('--p',100*(r.value-r.min)/(r.max-r.min)+'%')}}
P.addEventListener('input',e=>{
 if(panes[1].contains(e.target))gradient();
 if(panes[0].contains(e.target)&&!['startAt','endAt','mbps','mbpsPreset','fps'].includes(e.target.id))drawSpeed();
 refreshFields();update();
});
P.addEventListener('change',e=>{if(e.target.type==='number'&&e.target.id!=='mbps')e.target.value=number(e.target.id)});
$('bypass').onclick=()=>{comparing=!comparing;$('bypass').classList.toggle('on',comparing);$('bypass').setAttribute('aria-pressed',comparing);update()};
$('neutral').onclick=()=>{for(const r of panes[2].querySelectorAll('input'))r.value=r.defaultValue;if(comparing)$('bypass').click();refreshFields();update()};
function initPro(){gradient(false);refreshFields();drawSpeed();$('tab0').onclick()}


