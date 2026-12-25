
const get=id=>document.getElementById(id);
function language(en){document.documentElement.lang=en?'en':'pl';get('guidePL').hidden=en;get('guideEN').hidden=!en;get('guideLang').textContent=en?'PL':'EN';get('guideBack').textContent=en?'← Back to studio':'← Wróć do studia'}
get('guideBack').onclick=()=>location.href='ASCII-Studio-Cosmos.html';get('guideLang').onclick=()=>language(document.documentElement.lang==='pl');language(location.search.includes('en'));