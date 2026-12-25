let seed=761;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const stars=Array.from({length:400},()=>[960*random(),540*random(),random()**3*3+.6,random()*6]);
