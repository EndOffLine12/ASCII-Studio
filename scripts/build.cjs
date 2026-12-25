const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..'), read = p => fs.readFileSync(path.join(root, 'src', p), 'utf8');
const order = JSON.parse(read('studio/order.json'));
const guide = read('shared/guide.html'), galaxy = read('shared/galaxy-art.js');
function bundle(name) {
  let js = name === 'studio' ? order.map(f => read('studio/' + f)).join('') :
    read(name + '/main.js').replace('/* @galaxy */', () => galaxy);
  vm.compileFunction(js, [], { filename: name + '.bundle.js' });
  return read(name + '/template.html')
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
