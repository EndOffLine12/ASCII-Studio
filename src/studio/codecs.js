const formats=[
 ['MP4 · H.264','video/mp4;codecs=avc1.42001f'],
 ['WebM · VP9','video/webm;codecs=vp9'],
 ['WebM · VP8','video/webm;codecs=vp8'],
 ['WebM · AV1','video/webm;codecs=av01.0.08M.08'],
 ['MP4 · AV1','video/mp4;codecs=av01.0.08M.08'],
 ['MP4 · VP9','video/mp4;codecs=vp09.00.41.08'],
 ['MP4 · HEVC','video/mp4;codecs=hvc1.1.6.L93.B0']
];
const codec=$('codec');
if(view.captureStream && window.MediaRecorder?.isTypeSupported){
  for(const [label,mime] of formats){
    if(MediaRecorder.isTypeSupported(mime))codec.add(new Option(label,mime));
  }
  for(const ext of ['mp4','webm']){
    const mime='video/'+ext;
    if(!Array.from(codec.options).some(o=>o.value.startsWith(mime)) && MediaRecorder.isTypeSupported(mime))
      codec.add(new Option((ext==='mp4'?'MP4':'WebM')+' · Auto',mime));
  }
}
if(!codec.length){
  codec.add(new Option('Brak obsługi',''));
  codec.disabled=$('rec').disabled=true;
  $('rec').title='Ta przeglądarka nie obsługuje nagrywania obrazu.';
}
