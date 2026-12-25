const panes=[...document.querySelectorAll('.pane')],P=$('pro');
let comparing=false,cut=false,finishing=false,preparing=false;
const tr=(a,b)=>english?b:a;
$('expand').onclick=()=>{const d=$('drawer');d.hidden=!d.hidden;$('expand').setAttribute('aria-expanded',!d.hidden);if(!d.hidden)P.scrollIntoView({block:'nearest'})};
$('expand').setAttribute('aria-controls','drawer');$('expand').setAttribute('aria-expanded','false');
panes.forEach((p,i)=>$('tab'+i).onclick=()=>{panes.forEach((q,j)=>{q.hidden=i!==j;$('tab'+j).classList.toggle('on',i===j)});if(i===0)drawSpeed()});
for(const [id,k] of [['leftGrip',0],['rightGrip',1]]){
 const grip=$(id);
 const move=v=>{
   const [a,b]=bounds(),d=duration()||30;
   $('startAt').value=k?a:Math.max(0,Math.min(v,b-.05)).toFixed(3);
   $('endAt').value=k?Math.min(d,Math.max(v,a+.05)).toFixed(3):b;
   trim();jump(k?Math.max(a,bounds()[1]-.02):bounds()[0]);play(false);
 };
 grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);play(false)};
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId)){const rect=$('strip').getBoundingClientRect();move((e.clientX-rect.left)/rect.width*(duration()||30))}};
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(bounds()[k]+(e.key==='ArrowRight'?.1:-.1))}};
}


$('fps').value='30';$('mbps').value='12';
const bitrateField=$('mbps'), bitratePreset=$('mbpsPreset');
function syncBitratePreset(){
  const value=bitrateField.value;
  bitratePreset.value=[...bitratePreset.options].some(o=>o.value===value)?value:'custom';
  $('bitrateCustom').hidden=bitratePreset.value!=='custom';
}
bitratePreset.onchange=()=>{
  const custom=bitratePreset.value==='custom';
  $('bitrateCustom').hidden=!custom;
  if(custom){bitrateField.focus();bitrateField.select()}
  else bitrateField.value=bitratePreset.value;
};
function requestedBitrate(){
  const value=bitrateField.valueAsNumber;
  return bitrateField.validity.valid&&Number.isFinite(value)?Math.round(value*1000000):null;
}
syncBitratePreset();
