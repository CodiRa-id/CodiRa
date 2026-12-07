const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'assets', 'icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const icons = [
  ['react', 'react/react-original.svg'],
  ['typescript', 'typescript/typescript-original.svg'],
  ['tailwindcss', 'tailwindcss/tailwindcss-original.svg'],
  ['html5', 'html5/html5-original.svg'],
  ['css3', 'css3/css3-original.svg'],
  ['javascript', 'javascript/javascript-original.svg'],
  ['nodejs', 'nodejs/nodejs-original.svg'],
  ['supabase', 'supabase/supabase-original.svg'],
  ['git', 'git/git-original.svg'],
  ['github', 'github/github-original.svg'],
  ['vercel', 'vercel/vercel-original.svg'],
  ['netlify', 'netlify/netlify-plain.svg'],
  ['vscode', 'vscode/vscode-original.svg'],
  ['figma', 'figma/figma-original.svg']
];

async function run() {
  for (const [name, iconPath] of icons) {
    const url = `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${iconPath}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      fs.writeFileSync(path.join(outDir, `${name}.svg`), text, 'utf8');
      console.log(`Saved ${name}.svg`);
    } catch (e) {
      console.error(`Failed ${name}:`, e.message);
    }
  }
  console.log('All icons downloaded successfully!');
}

run();
