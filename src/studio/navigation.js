$('faqBtn').onclick=()=>location.hash='faq';
$('guideBack').onclick=()=>location.hash='studio';
$('showSky').onclick=()=>location.hash='galaxy';
$('return').onclick=()=>location.hash='studio';
let savedPlaying=false,savedSky=true,subpage=false;
function route(){
 const faq=location.hash==='#faq',wall=location.hash==='#galaxy';
 if((faq||wall)&&!subpage){savedPlaying=playing;savedSky=galaxyOn;if(!exportJob)play(false)}
 document.body.classList.toggle('faq',faq);document.body.classList.toggle('wall',wall);
 if(wall){galaxyOn=true;applyGalaxy()}
 if(!faq&&!wall&&subpage){galaxyOn=savedSky;applyGalaxy();if(savedPlaying&&!exportJob)play(true)}
 subpage=faq||wall;window.scrollTo(0,0);paintGalaxy();
 document.title=faq?'ASCII Studio · FAQ':wall?'ASCII Studio · Milky Way':'ASCII Studio';
}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(e.key==='Escape'&&subpage)location.hash='studio'});
let initialEN=false;try{initialEN=localStorage.getItem('ascii-lang')==='en'}catch{}
initPro();setInk('#75edff',false);locale(initialEN);route();
