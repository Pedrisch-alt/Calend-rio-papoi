// Junta www/index.html + scripts + imagem em um único texto e grava em src/html.ts
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, '..', 'www');
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
const img = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(www, 'mn.jpg')).toString('base64');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) =>
  '<script>' + fs.readFileSync(path.join(www, f), 'utf8').replace(/<\/script>/g, '<\\/script>') + '</script>');
html = html.split('mn.jpg').join(img);
fs.mkdirSync(path.join(__dirname, '..', 'src'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'src', 'html.ts'), 'export default ' + JSON.stringify(html) + ';\n');
console.log('html.ts gerado,', Math.round(html.length / 1024), 'KB');
