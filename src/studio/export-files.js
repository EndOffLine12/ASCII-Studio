function save(blob,ext){
  if(!blob||!blob.size)return tell('Brak danych do zapisania.');
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='ASCII-Studio.'+ext; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('png').onclick=()=>{render();view.toBlob(b=>save(b,'png'));};
$('txt').onclick=()=>{render();save(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),'txt');};
