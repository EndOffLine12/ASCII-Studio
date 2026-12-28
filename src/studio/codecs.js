const formats=[
  ['mp4','avc','H.264','avc1.42001f'],
  ['webm','vp9','VP9','vp9'],
  ['webm','vp8','VP8','vp8'],
  ['webm','av1','AV1','av01.0.08M.08'],
  ['mp4','av1','AV1','av01.0.08M.08'],
  ['mp4','vp9','VP9','vp09.00.41.08'],
  ['mp4','hevc','HEVC','hvc1.1.6.L93.B0']
].map(([extension,codec,label,token])=>({
  extension,codec,label:extension.toUpperCase()+' · '+label,value:'video/'+extension+';codecs='+token
}));
const codec=$('codec');
if(window.VideoEncoder&&window.VideoFrame){
  for(const format of formats)codec.add(new Option(format.label,format.value));
}else{
  const option=new Option('Brak obsługi','');
  codec.add(option);
  $('rec').disabled=true;
  $('rec').dataset.exportUnavailable='true';
}
