for(const [group,names] of Object.entries({
  'Techniczne':['Bahnschrift','Cascadia Mono','Cascadia Code','Menlo','Monaco','JetBrains Mono','Fira Code','Roboto Mono','DejaVu Sans Mono','Liberation Mono'],
  'Bezszeryfowe':['Arial','Verdana','Tahoma','Trebuchet MS','Segoe UI','Franklin Gothic Medium','Impact','Arial Black','Comic Sans MS','Helvetica Neue'],
  'Szeryfowe':['Georgia','Cambria','Times New Roman','Palatino Linotype','Sylfaen']
})){
  const opt=document.createElement('optgroup');opt.label=group;$('font').append(opt);
  for(const name of names){
    const face=new FontFace('Local'+name.replaceAll(' ',''),'local("'+name+'")');
    face.load().then(()=>{
      document.fonts.add(face);
      const option=new Option(name,face.family);option.style.fontFamily=face.family;
      opt.append(option);
    }).catch(()=>{});
  }
}
function family(){return $('font').value==='monospace'?'monospace':'"'+$('font').value+'", monospace'}
