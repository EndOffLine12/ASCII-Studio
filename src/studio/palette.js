const channels=['red','green','blue'];
function rgbValues(){return $('ink').value.slice(1).match(/../g).map(s=>parseInt(s,16))}
function setInk(v,choose=true){
 $('ink').value=v;const rgb=rgbValues();
 channels.forEach((id,i)=>$(id).value=rgb[i]);
 if(choose)$('mode').selectedIndex=4;
 update();
}
$('ink').oninput=e=>setInk(e.target.value);
for(const id of channels){
 $(id).oninput=()=>{if($(id).value==='')return;
  $(id).value=Math.round(clamp(val(id)));
  $('ink').value='#'+channels.map(k=>Math.round(clamp(val(k))).toString(16).padStart(2,'0')).join('');
  $('mode').selectedIndex=4;update();
 };
 $(id).onchange=()=>setInk($('ink').value);
}
for(const hex of ['#75edff','#b49aff','#ff79b2','#ffad61','#ffea89','#75ffc4','#ffffff','#17204a']){
 const b=document.createElement('button');b.title=hex;b.setAttribute('aria-label',hex);b.style.background=hex;b.onclick=()=>setInk(hex);$('swatches').append(b);
}
