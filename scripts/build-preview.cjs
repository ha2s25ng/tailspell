const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '..'));
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const changes = JSON.parse(read('tests/logic/test-fixture.json'));
let html = read('index.html').replace('<title>', '<meta name="robots" content="noindex"><title>테스트 · ');
for (const file of ['rules', 'runtime']) {
  let code = read('game/' + file + '.js');
  for (const [source, replacement] of changes) {
    code = code.replace(source, () => replacement);
  }
  if (file === 'rules' && !code.includes("saveKey:'nemo_test_5916_save'")) throw Error('Missing test save key');
  if (file === 'runtime' && (!code.includes('NEMO_TEST_CONTROLS') || !code.includes('function rankConfigured(){return false;'))) throw Error('Missing test isolation');
  fs.writeFileSync('test-' + file + '.js', code);
  html = html.replace('./game/' + file + '.js', './test-' + file + '.js');
}
html = html.replace(/<script src="\.\/game\/updates\.js[^"]*"><\/script>/, '');
html = html.replace('</body>', () => read('tests/tools/panel.html') + '</body>');
fs.writeFileSync('test.html', html);
