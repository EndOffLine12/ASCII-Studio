
/*
 * Versioned local boundary for future Copilot integration.
 * The editor's controls remain the authoritative source of settings.
 * No network, model calls, asset paths, execution of code or automatic export.
 */
const studioSettings = (() => {
  const VERSION = 1;
  const modeNames = ['original','mono','phosphor','amber','rgb','gradient'];
  const catalog = Object.create(null);
  const numberFields = [
    ...controls.map(([id])=>id),
    'expo','temp','dark','lights','black','white','sharp','poster','soft','split','zoom','turn','panX','panY',
    'degrees','middle','flow','strength',
    'startAt','endAt','v0','v1','v2','fadeIn','fadeOut','volume','offsetAudio','audioIn','audioOut','mbps'
  ];
  for (const id of numberFields) catalog[id] = { type:'number' };
  for (const id of ['edges','invert','mirror','loopClip']) catalog[id] = { type:'boolean' };
  for (const id of ['ink','paper','color0','color1','color2']) catalog[id] = { type:'color' };
  for (const id of ['mapping','scheme','ramp','font','codec','animationIn','animationOut']) catalog[id] = { type:'select' };
  for (const id of ['size','fps']) catalog[id] = { type:'numeric-select' };
  catalog.mode = { type:'mode' };
  catalog.chars = { type:'characters' };
  catalog.contextWords = { type:'text' };
  catalog.trimEnabled = { type:'boolean', virtual:true };
  catalog.speedPoints = { type:'points', virtual:true };
  const keys = Object.keys(catalog);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const clone = o => JSON.parse(JSON.stringify(o));
  const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b);
  function plain(o) {
    return o!==null && typeof o==='object' &&
      (Object.getPrototypeOf(o)===Object.prototype || Object.getPrototypeOf(o)===null);
  }
  function ensure(condition, message) {
    if (!condition) throw new Error(message);
  }
  function assertIdle() {
    ensure(!exportJob, 'Editor is exporting a video.');
    ensure(!scrubbing&&dragID===null, 'Finish moving the timeline or speed point first.');
  }
  function schema() {
    const fields = {};
    for (const id of keys) {
      const field = catalog[id];
      let spec = {type:field.type};
      if (field.type==='number') {
        spec.min = Number($(id).min); spec.max = Number($(id).max);
        if ($(id).type==='range') spec.integer = true;
      } else if (['select','numeric-select'].includes(field.type)) {
        const opts = Array.from($(id).options, o=>o.value);
        spec.values = field.type==='numeric-select'?opts.map(Number):opts;
        if (id==='font') spec.labels = Array.from($(id).options, o=>({value:o.value,label:o.text}));
      } else if (field.type==='mode') spec.values = [...modeNames];
      else if (field.type==='characters'||field.type==='text') spec.maxLength=$(id).maxLength;
      else if (field.type==='points') spec = {...spec,minCount:2,maxCount:128,x:[0,1],y:[.25,4],ordered:true,fixedEndpoints:true,emptyForNonManual:true};
      fields[id]=spec;
    }
    return {version:VERSION,fields};
  }
  function settings() {
    const result={};
    for (const id of keys) {
      const kind=catalog[id].type;
      if (id==='trimEnabled') result[id]=cut;
      else if (id==='speedPoints') result[id]=points.map(p=>({x:p.x,y:p.y}));
      else if (kind==='number') result[id]=$(id).type==='number'?number(id):val(id);
      else if (kind==='numeric-select') result[id]=val(id);
      else if (kind==='mode') result[id]=modeNames[$('mode').selectedIndex];
      else if (kind==='boolean') result[id]=$(id).checked;
      else result[id]=$(id).value;
    }
    return result;
  }
  function context() {
    return {
      sourceRevision, sourceKind:source===demo.canvas?'demo':video()?'video':'image',
      duration:duration(), width:source.videoWidth||source.naturalWidth||source.width||0,
      height:source.videoHeight||source.naturalHeight||source.height||0,
      position:pos(), audioLoaded:audioReady, audioDuration:audioReady&&Number.isFinite(soundtrack.duration)?soundtrack.duration:0,
      recording:!!exportJob, language:english?'en':'pl'
    };
  }
  function snapshot() {return {version:VERSION, context:context(),settings:settings()};}
  function validateValue(id,value,spec) {
    switch(spec.type) {
      case 'number':
        ensure(typeof value==='number'&&Number.isFinite(value)&&value>=spec.min&&value<=spec.max&&(!spec.integer||Number.isInteger(value)), id+' is outside its numeric range.');break;
      case 'boolean': ensure(typeof value==='boolean',id+' must be boolean.');break;
      case 'color': ensure(typeof value==='string'&&/^#[a-fA-F0-9]{6}$/.test(value),id+' must be #RRGGBB.');return value.toLowerCase();
      case 'select': case 'numeric-select': case 'mode': ensure(spec.values.includes(value),id+' is not an available option.');break;
      case 'characters': ensure(typeof value==='string'&&value.length<=64,id+' must contain at most 64 characters.');break;
      case 'text': {
        ensure(typeof value==='string',id+' must be text.');
        const normalized=value.replace(/\r\n?/g,'\n');
        ensure(normalized.length<=spec.maxLength,id+' is too long.');
        return normalized;
      }
      case 'points':
        ensure(Array.isArray(value)&&value.length<=128&&(value.length===0||value.length>=2),'Invalid speed point count.');
        for(let i=0;i<value.length;i++){
          const p=value[i];
          ensure(plain(p)&&Object.keys(p).length===2&&own(p,'x')&&own(p,'y'),'Invalid speed point.');
          ensure(typeof p.x==='number'&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&typeof p.y==='number'&&Number.isFinite(p.y)&&p.y>=.25&&p.y<=4,'Speed point is outside its range.');
          ensure(i===0?p.x===0:i===value.length-1?p.x===1&&p.x>value[i-1].x:p.x>value[i-1].x,'Speed points must be strictly ordered with fixed endpoints.');
        }
        return clone(value);
      default: throw new Error('Unsupported field.');
    }
    return value;
  }
  function validatePatch(patch,before) {
    ensure(plain(patch), 'Settings patch must be a plain object.');
    const specs=schema().fields, next=clone(before);
    for(const id of Object.keys(patch)) {
      ensure(own(catalog,id),'Unknown setting: '+id);
      const desc=Object.getOwnPropertyDescriptor(patch,id);
      ensure(desc&&own(desc,'value'),'Settings cannot contain accessors.');
      next[id]=validateValue(id,desc.value,specs[id]);
    }
    if(own(patch,'scheme'))for(let i=0;i<3;i++)if(!own(patch,'color'+i))next['color'+i]=schemes[next.scheme][i];
    if(!own(patch,'mode')){
      if(['scheme','color0','color1','color2','mapping','degrees','middle','flow','strength'].some(k=>own(patch,k)))next.mode='gradient';
      else if(own(patch,'ink'))next.mode='rgb';
    }
    if ((own(patch,'startAt')||own(patch,'endAt'))&&!own(patch,'trimEnabled')) next.trimEnabled=true;
    if (own(patch,'speedPoints')&&!own(patch,'ramp')&&next.speedPoints.length) next.ramp='manual';
    if (next.ramp==='manual'&&!next.speedPoints.length) {
      const start=next.v0;
      next.speedPoints=[{x:0,y:start},{x:.5,y:before.ramp==='flat'?start:next.v1},{x:1,y:before.ramp==='flat'?start:next.v2}];
    }
    if (next.trimEnabled&&['startAt','endAt','trimEnabled'].some(id=>!equal(before[id],next[id]))) {
      const d=duration();
      ensure(d>0&&next.startAt>=0&&next.endAt<=d+.001&&next.endAt-next.startAt>=Math.min(d,.04)-.000001,'Trim must be inside the current clip.');
      next.endAt=Math.min(d,next.endAt);
    }
    return next;
  }
  const changes=(before,after)=>keys.filter(k=>!equal(before[k],after[k])).map(k=>({key:k,before:clone(before[k]),after:clone(after[k])}));
  const proposals=new Map();
  let nextId=0;
  function identity() {return {sourceRevision,source,url,soundURL,pending};}
  function sameIdentity(i) {return i.sourceRevision===sourceRevision&&i.source===source&&i.url===url&&i.soundURL===soundURL&&i.pending===pending;}
  function propose(patch) {
    assertIdle();
    const before=settings(), after=validatePatch(patch,before), diff=changes(before,after);
    const id='settings-'+(++nextId);
    proposals.set(id,{before,after,diff,identity:identity(),duration:duration()});
    // Limit local pending proposals without retaining any media.
    if(proposals.size>32)proposals.delete(proposals.keys().next().value);
    return clone({id,version:VERSION,before,after,changes:diff});
  }
  function writeState(target) {
    // Update controls directly in one transaction. Rebuild derived caches once.
    for(const id of keys) {
      const kind=catalog[id].type;
      if(catalog[id].virtual)continue;
      if(kind==='mode') $('mode').selectedIndex=modeNames.indexOf(target[id]);
      else if(kind==='boolean') $(id).checked=target[id];
      else $(id).value=String(target[id]);
    }
    syncBitratePreset();
    cut=target.trimEnabled;
    points=clone(target.speedPoints);activePoint=Math.min(activePoint,Math.max(0,points.length-1));
    setInk(target.ink,false);gradient(false);refreshFields();drawSpeed();timeline();update();
  }
  function apply(id) {
    assertIdle();
    const p=proposals.get(id);
    ensure(p,'Unknown or expired settings proposal.');
    ensure(sameIdentity(p.identity)&&Math.abs(duration()-p.duration)<.001,'Source changed. Create a new settings proposal.');
    ensure(equal(settings(),p.before),'Settings changed. Create a new settings proposal.');
    // Revalidate current dropdown options (fonts and codecs may have changed).
    const specs=schema().fields;for(const {key,after} of p.diff) validateValue(key,after,specs[key]);
    if(p.diff.length) {
      try {writeState(p.after);}
      catch(error) {writeState(p.before);throw error;}
      const [a,b]=bounds();
      if(cut&&(pos()<a||pos()>=b))jump(a);
    }
    proposals.delete(id);
    const actual=settings();
    return clone({id,version:VERSION,sourceRevision,before:p.before,after:actual,changes:changes(p.before,actual)});
  }
  function discard(id) {return proposals.delete(id);}
  // Future callers can use a prior transaction's before/after settings to propose restoration.
  // Source, audio import, actual seeking and exporting are outside the AI settings boundary.
  return Object.freeze({version:VERSION,schema,snapshot,propose,apply,discard});
})();
Object.defineProperty(window,'ASCIIStudioSettings',{value:studioSettings,writable:false,configurable:false});

