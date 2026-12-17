const fs = require('node:fs');
const path = require('node:path');

const game = path.resolve(__dirname, '../game');
const read = name => fs.readFileSync(path.join(game, name), 'utf8').replaceAll('\r\n', '\n');
const runtime = read('engine.js').replace(/^\/\/ @include (combat\.js|rendering\.js)\n/gm, (_, name) => read(name));
if (process.argv.includes('--check')) {
  if (read('runtime.js') !== runtime) throw new Error('Run node scripts/build-runtime.cjs to update the browser runtime.');
} else {
  fs.writeFileSync(path.join(game, 'runtime.js'), runtime);
}
