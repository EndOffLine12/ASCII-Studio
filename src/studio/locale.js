const dict={
'＋ Otwórz plik':'＋ Open file','✦ Tło':'✦ Background','Galaktyka':'Galaxy','Zmień demo':'Switch demo','Pauza':'Pause','Odtwórz':'Play','⛶ Pełny ekran':'⛶ Full screen','Obraz ASCII':'ASCII image','Resetuj':'Reset','Kolor':'Color','Oryginalny':'Original','Fosfor':'Phosphor','Bursztyn':'Amber','Czcionka':'Font','Czcionka z pliku':'Custom font','Znaki':'Characters','Rozmiar':'Size','TONY I EFEKTY':'TONE & EFFECTS','Podkreśl kontury':'Edges','Odbicie':'Mirror','Negatyw':'Negative','Kolumny':'Columns','Jasność':'Brightness','Kontrast':'Contrast','Poświata':'Bloom','Linie CRT':'CRT lines','Nasycenie':'Saturation','Winieta':'Vignette','Fala':'Wave','Ziarno':'Grain','Znaki RGB':'RGB ink','Tło obrazu':'Canvas','Wybierz plik':'Choose file','Wróć do studia':'Back to studio','Techniczne':'Technical','Bezszeryfowe':'Sans serif','Szeryfowe':'Serif','Brak obsługi':'Unavailable','Format i kodek nagrania':'Recording format and codec','Format pliku i kodek wideo':'File format and video codec','Pozycja na osi czasu':'Timeline position','Animowane tło ASCII':'Animated ASCII background','Nagraj':'Record','Zakończ':'Stop',
'Opcjonalnie wybierz plik TTF, OTF, WOFF lub WOFF2. Czcionka działa tylko w tej karcie do odświeżenia strony.':'Choose a TTF, OTF, WOFF or WOFF2 file. The font stays in this tab until you reload it.',
'Przeciągnij zdjęcie lub film do okna. Pliki pozostają na komputerze.':'Drop a photo or video here. Files stay on your device.',
'Nie udało się odczytać czcionki.':'Could not read the font.',
'Dźwięk możesz dodać w ustawieniach zaawansowanych.':'You can add audio in Advanced settings.',
'Błąd odczytu. Spróbuj PNG, JPG, WebM lub MP4 z obsługiwanym kodekiem.':'Cannot open file. Try PNG, JPG, WebM or MP4 with a supported codec.',
'Pełny ekran niedostępny.':'Full screen is unavailable.','Brak danych do zapisania.':'No data to save.',
'Ta przeglądarka nie obsługuje nagrywania obrazu.':'Video recording is unavailable in this browser.',
'Nagranie zakończone. Plik ':'Recording complete. File ','Nagrywanie bez dźwięku · ':'Silent recording · ','. Pozostaw kartę widoczną. Kliknij „Zakończ”, aby pobrać film.':'. Keep this tab visible. Click Stop to download.',
'Nie udało się nagrać w ':'Could not record in ','. Wybierz inny kodek lub mniejszą rozdzielczość.':'. Try another codec or a lower resolution.'
};
function translate(s){
 if(!english)return s;
 if(dict[s])return dict[s];
 for(const [a,b] of Object.entries(dict))if(a.length>17)s=s.replace(a,b);
 return s;
}
const fixed=[];
for(const root of document.querySelectorAll('header,main,#return')){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
  const n=walk.currentNode,txt=n.nodeValue.trim();
  if(dict[txt]&&!['msg','play','rec'].includes(n.parentElement.id))fixed.push([n,n.nodeValue,txt]);
 }
}
const attrs=[];
for(const el of document.querySelectorAll('[aria-label],[title],optgroup')){
 for(const a of ['aria-label','title','label'])if(dict[el.getAttribute(a)])attrs.push([el,a,el.getAttribute(a)]);
}
function locale(en){
 english=en;proLocale();document.documentElement.lang=en?'en':'pl';
 for(const [n,v,key] of fixed)n.nodeValue=v.replace(key,translate(key));
 for(const [el,a,v] of attrs)el.setAttribute(a,translate(v));
 $('language').textContent=$('guideLang').textContent=en?'PL':'EN';
 $('language').title=$('guideLang').title=en?'Polski':'English';
 $('guidePL').hidden=en;$('guideEN').hidden=!en;
 $('guideBack').textContent=en?'← Back to studio':'← Wróć do studia';
 $('play').textContent=translate(playing?'Pauza':'Odtwórz');
 $('rec').textContent=translate(recorder?'Zakończ':'Nagraj');
 $('msg').textContent=translate(lastMessage);
 $('galaxy-toggle').title=en?(galaxyOn?'Hide background':'Show background'):(galaxyOn?'Wyłącz tło ASCII':'Włącz tło ASCII');
 timeline();update();
 try{localStorage.setItem('ascii-lang',en?'en':'pl')}catch{}
}
$('language').onclick=$('guideLang').onclick=()=>locale(!english);
