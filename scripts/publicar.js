// Gera o instalador e cria a versão no GitHub (precisa do "gh" logado).
// Rodar: npm run publicar   (antes, suba o número da versão no package.json)
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version } = require('../package.json');
const run = (cmd) => execSync(cmd, { cwd: root, stdio: 'inherit' });

run('npx electron-builder --win nsis --publish never');

const dist = path.join(root, 'dist');
const exe = `Daily-Setup-${version}.exe`;
const files = [exe, `${exe}.blockmap`, 'latest.yml'].map((f) => path.join(dist, f));
for (const f of files) if (!fs.existsSync(f)) throw new Error('Faltou o arquivo ' + f);

const notes = process.argv[2] || `Daily ${version}`;
run(`gh release create v${version} ${files.map((f) => `"${f}"`).join(' ')} --title "Daily ${version}" --notes "${notes.replace(/"/g, "'")}"`);
console.log(`\nVersão ${version} publicada. Quem tem o app recebe sozinho ao abrir.`);
