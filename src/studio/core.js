
'use strict';
const $ = id => document.getElementById(id);
const view=$('view'), ctx=view.getContext('2d');
const layer=()=>document.createElement('canvas').getContext('2d',{willReadFrequently:true});
const sample=layer(), demo=layer(), glow=layer();
demo.canvas.width=960; demo.canvas.height=540;
const controls=[['cols','Kolumny',40,360,182],['gain','Jasność',-80,80,10],['contrast','Kontrast',30,220,112],
 ['bloom','Poświata',0,100,35],['glitch','Glitch',0,100,0],['crt','Linie CRT',0,100,0],['gamma','Gamma',30,250,100],['sat','Nasycenie',0,200,100],['vig','Winieta',0,100,0],['wave','Fala',0,100,0],['grain','Ziarno',0,100,0]];
const val=id=>Number($(id).value);
let english=false,lastMessage=$('msg').textContent;const tell=text=>{lastMessage=text;$('msg').textContent=translate(text)};
for(const [id,title,min,max,start] of controls){
  $('sliders').insertAdjacentHTML('beforeend',`<div><label for="${id}">${title}<output id="${id}Out"></output></label><input id="${id}" type="range" min="${min}" max="${max}" value="${start}"></div>`);
}
let source=demo.canvas, nameTag='Saturn', playing=true, t=0, lines=[];
let exportJob=null, pending=0, url='', sourceFile=null, dirty=true, sourceRevision=0;
const video=()=>source instanceof HTMLVideoElement;
function update(){
  for(const [id] of controls) $(id+'Out').value=val(id);
  $('sample').style.fontFamily=family();
  const usingWords=!!$('contextWords').value.trim();
  $('chars').disabled=$('edges').disabled=usingWords;
  for(const [id] of controls){const el=$(id);el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%')}
  if(typeof invalidatePreview==='function')invalidatePreview();
  dirty=true;
}
$('reset').onclick=()=>{
  for(const [id,,,,start] of controls) $(id).value=start;
  $('mode').selectedIndex=$('font').selectedIndex=0;
  $('neutral').click();$('paper').value='#040509';$('invert').checked=$('mirror').checked=false;setInk('#75edff',false);$('edges').checked=true; $('chars').value=$('chars').defaultValue; $('contextWords').value=''; update();
};
document.querySelector('aside').oninput=update;
$('choose').onclick=()=>$('custom').click();$('custom').onchange=async e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f)return;
  try{
    const face=new FontFace('Studio'+Date.now(),await f.arrayBuffer());
    document.fonts.add(await face.load());
    $('font').add(new Option(f.name,face.family,true,true)); update();
  }catch{tell('Nie udało się odczytać czcionki.');}
};
