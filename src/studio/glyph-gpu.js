// WebGL2 instanced glyph atlas. Preview only, with Canvas2D fallback.
let glyphGPU=null,gpuUnavailable=false;
function makeGlyphGPU(){
 const surface=new OffscreenCanvas(2,2),gl=surface.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL2 unavailable');
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec2 corner;
 layout(location=1) in vec2 pos;
 layout(location=2) in vec4 color;
 layout(location=3) in float index;
 uniform vec2 viewport;uniform vec2 tile;uniform vec2 atlas;
 out vec2 uv;out vec4 ink;
 void main(){vec2 p=pos+(corner-0.5)*tile;vec2 clip=p/viewport*2.0-1.0;gl_Position=vec4(clip.x,-clip.y,0,1);
 uv=(vec2(index*tile.x,0)+corner*tile)/atlas;ink=color;}`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;
 in vec2 uv;in vec4 ink;uniform sampler2D glyphs;out vec4 outColor;
 void main(){float a=texture(glyphs,uv).a;outColor=vec4(ink.rgb,a*ink.a);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);
 for(const [loc,n,offset] of [[1,2,0],[2,4,8],[3,1,24]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,28,offset);gl.vertexAttribDivisor(loc,1)}
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 let cacheKey='',glyphs=[],tw=0,th=0,index=new Map(),buffer=new Float32Array(0),count=0;
 const uniform=k=>gl.getUniformLocation(program,k);
 return {
 begin(W,H,dx,dy,font,ramp,split,maxCells){
  if(split||gl.isContextLost()||ramp.some(c=>!/^[\x20-\x7e]$/.test(c)))return false;
  glyphs=[...new Set([...ramp,'|','-','/','\\'])].filter(c=>c!==' ');
  if(!glyphs.length)return false;
  tw=Math.ceil(dx)+4;th=Math.ceil(dy*1.6)+4;
  if(tw*glyphs.length>gl.getParameter(gl.MAX_TEXTURE_SIZE)||th>gl.getParameter(gl.MAX_TEXTURE_SIZE)||W>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||H>gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))return false;
  const key=[tw,th,dx,dy,font,glyphs.join('')].join('|');
  if(surface.width!==W)surface.width=W;if(surface.height!==H)surface.height=H;
  gl.useProgram(program);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  if(cacheKey!==key){
   const atlas=new OffscreenCanvas(tw*glyphs.length,th),g=atlas.getContext('2d');g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';
   index=new Map();glyphs.forEach((c,i)=>{index.set(c,i);g.save();g.beginPath();g.rect(i*tw,0,tw,th);g.clip();g.fillText(c,(i+.5)*tw,th/2,dx);g.restore()});
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);cacheKey=key;
  }
  if(buffer.length<maxCells*7)buffer=new Float32Array(maxCells*7);count=0;
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(uniform('viewport'),W,H);gl.uniform2f(uniform('tile'),tw,th);gl.uniform2f(uniform('atlas'),tw*glyphs.length,th);gl.uniform1i(uniform('glyphs'),0);return true;
 },
 glyph(c,x,y,r,g,b){const k=count*7;buffer[k]=x;buffer[k+1]=y;buffer[k+2]=Math.round(clamp(r))/255;buffer[k+3]=Math.round(clamp(g))/255;buffer[k+4]=Math.round(clamp(b))/255;buffer[k+5]=1;buffer[k+6]=index.get(c);count++},
 finish(target){gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferData(gl.ARRAY_BUFFER,buffer.subarray(0,count*7),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU rendering failed');target.drawImage(surface,0,0)}
 };
}
function startGlyphGPU(...args){
 if(spec.engine!=='gpu'||gpuUnavailable)return false;
 try{glyphGPU??=makeGlyphGPU();return glyphGPU.begin(...args)}catch(e){gpuUnavailable=true;return false}
}
