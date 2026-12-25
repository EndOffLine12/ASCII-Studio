const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..'), read = p => fs.readFileSync(path.join(root, 'src', p), 'utf8');
const order = JSON.parse(read('studio/order.json'));
const guide = read('shared/guide.html'), galaxy = read('shared/galaxy-art.js');
const favicon = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><defs><linearGradient id=\"g\" x2=\"1\" y2=\"1\"><stop stop-color=\"#45DFC3\"/><stop offset=\"1\" stop-color=\"#9675FF\"/></linearGradient></defs><rect width=\"64\" height=\"64\" rx=\"13\" fill=\"#101317\"/><path d=\"M22 17H13V47H22M42 17H51V47H42M37 16L27 48\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>";
const iconLink = '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,' + encodeURIComponent(favicon) + '">';
function bundle(name) {
  let js = name === 'studio' ? order.map(f => read('studio/' + f)).join('') :
    read(name + '/main.js').replace('/* @galaxy */', () => galaxy);
  vm.compileFunction(js, [], { filename: name + '.bundle.js' });
  return read(name + '/template.html').replace('</title>', () => '</title>\n' + iconLink)
    .replace('<!-- @style -->', () => read(name + '/style.css') + (name === 'studio' ? read('studio/copilot.css') : ''))
    .replace('<!-- @guide -->', () => guide)
    .replace('<!-- @copilot -->', () => name === 'studio' ? read('studio/copilot.html') : '')
    .replace('<!-- @script -->', () => js);
}
const outputs = { 'ASCII-Studio-Cosmos.html':'studio', 'ASCII-FAQ.html':'faq', 'ASCII-Milky-Way.html':'wallpaper' };
const dist = path.join(root, 'dist');
if (!process.argv.includes('--check')) fs.mkdirSync(dist, { recursive: true });
for (const [file, name] of Object.entries(outputs)) {
  const built = bundle(name), location = path.join(dist, file);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(location) || fs.readFileSync(location,'utf8') !== built) {
      console.error(file + ' differs from source'); process.exitCode = 1;
    } else console.log(file + ' up to date');
  } else {
    fs.writeFileSync(location, built, 'utf8'); console.log(file + ' built');
  }
}

// Web build: same classic script and CSS cascade, served as separate assets.
const web = path.join(root, 'web');
function emit(relative, content) {
  const target = path.join(web, relative);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) {
      console.error('web/' + relative + ' differs from source'); process.exitCode = 1;
    }
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }
}
for (const [file, name] of Object.entries(outputs)) {
  const css = read(name + '/style.css') + (name === 'studio' ? read('studio/copilot.css') : '');
  const js = name === 'studio' ? order.map(f => read('studio/' + f)).join('') :
    read(name + '/main.js').replace('/* @galaxy */', () => galaxy);
  const html = read(name + '/template.html').replace('</title>', () => '</title>\n' + iconLink)
    .replace('<style><!-- @style --></style>', `<link rel="stylesheet" href="assets/${name}.css">`)
    .replace('<!-- @guide -->', () => guide)
    .replace('<!-- @copilot -->', () => name === 'studio' ? read('studio/copilot.html') : '')
    .replace('<script><!-- @script --></script>', `<script src="assets/${name}.js"></script>`);
  emit(file, html);
  if (name === 'studio') emit('index.html', html);
  emit('assets/' + name + '.css', css);
  emit('assets/' + name + '.js', js);
}
console.log('Web build ' + (process.argv.includes('--check') ? 'checked' : 'generated'));
