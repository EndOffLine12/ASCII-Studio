const soundtrack=new Audio();let ac,mediaIn,volumeNode,audioBus,soundURL='',audioReady=false;
function removeSound(){
 soundtrack.pause();soundtrack.removeAttribute('src');soundtrack.load();audioReady=false;
 if(soundURL)URL.revokeObjectURL(soundURL);soundURL='';$('song').textContent='';$('sound').value='';
}
$('removeSound').onclick=removeSound;$('music').onclick=()=>$('sound').click();
$('sound').onchange=()=>{
 const f=$('sound').files[0];if(!f)return;removeSound();
 if(!ac){ac=new AudioContext();mediaIn=ac.createMediaElementSource(soundtrack);volumeNode=ac.createGain();audioBus=ac.createMediaStreamDestination();mediaIn.connect(volumeNode);volumeNode.connect(ac.destination);volumeNode.connect(audioBus)}
 ac.resume();soundURL=URL.createObjectURL(f);soundtrack.src=soundURL;
 soundtrack.onloadedmetadata=()=>{audioReady=true;$('song').textContent=f.name+' · '+soundtrack.duration.toFixed(2)+' s';play(false);jump(bounds()[0])};
 soundtrack.onerror=()=>{if(soundURL){removeSound();tell(tr('Nie można odczytać tego pliku audio.','Cannot read the audio file.'))}};
};
function syncSound(){
 if(!audioReady)return;
 const [a,b]=bounds(),p=(pos()-a)/(b-a),sec=elapsed(p),want=sec+number('offsetAudio');
 if(!playing||scrubbing||p<0||p>=1||want>=soundtrack.duration||video()&&(source.seeking||source.readyState<2)){soundtrack.pause();return}
 volumeNode.gain.value=val('volume')/100*Math.max(0,Math.min(1,number('audioIn')?sec/number('audioIn'):1,number('audioOut')?(timing[200]-sec)/number('audioOut'):1));
 if(Math.abs(soundtrack.currentTime-want)>.14||soundtrack.paused)soundtrack.currentTime=want;
 if(soundtrack.paused)soundtrack.play().catch(()=>{});
}
