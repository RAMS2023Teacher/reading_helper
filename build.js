// Packs the app into one file, reading-helper.html, that can be shared
// through Google Drive, Classroom or a USB stick and opened in Chrome.
const fs = require('fs');
const read = (p) => fs.readFileSync(__dirname + '/' + p, 'utf8');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => '<style>\n' + read('css/style.css') + '</style>');
for (const js of ['js/syllables.js', 'js/app.js']) {
  html = html.replace('<script src="' + js + '"></script>', () => '<script>\n' + read(js) + '</script>');
}
if (/(href|src)="(css|js)\//.test(html)) throw new Error('something was not inlined');
fs.writeFileSync(__dirname + '/reading-helper.html', html);
console.log('wrote reading-helper.html', html.length, 'bytes');
