const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(__dirname, '../../..');
const dist = path.join(projectRoot, 'dist');
const rawBase = process.env.BASE_PATH || '';
const basePath = rawBase.replace(/\/$/, '');
const hasBasePath = basePath && basePath !== '/';
const isVercel = process.env.VERCEL === '1';

console.log(`[build-web] Starting Expo web export...`);
console.log(`[build-web] Base path: "${basePath}" (patching: ${hasBasePath})`);
console.log(`[build-web] Node version: ${process.version}`);
console.log(`[build-web] Vercel build: ${isVercel}`);

try {
  execSync(`pnpm exec expo export --platform web --output-dir dist`, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NODE_OPTIONS: '--max-old-space-size=2048',
      ...(hasBasePath ? { EXPO_ROUTER_BASE_URL: basePath + '/' } : {}),
    },
  });
} catch (err) {
  console.error('[build-web] expo export failed:', err.message);
  process.exit(1);
}

if (hasBasePath) {
  const indexPath = path.join(dist, 'index.html');
  if (fs.existsSync(indexPath)) {
    let html = fs.readFileSync(indexPath, 'utf-8');
    html = html.replace(/(src|href)="\/_expo\//g, `$1="${basePath}/_expo/`);
    html = html.replace(/(src|href)="\/assets\//g, `$1="${basePath}/assets/`);
    html = html.replace(/(src|href)="\/favicon/g, `$1="${basePath}/favicon`);
    fs.writeFileSync(indexPath, html, 'utf-8');
    console.log('[build-web] Patched index.html asset paths for base path:', basePath);
  }

  const expoStaticDir = path.join(dist, '_expo', 'static', 'js', 'web');
  if (fs.existsSync(expoStaticDir)) {
    const files = fs.readdirSync(expoStaticDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const filePath = path.join(expoStaticDir, file);
      let content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes(`"${basePath}/_expo/"`)) {
        content = content.replace(/"\/\_expo\//g, `"${basePath}/_expo/`);
        content = content.replace(/"\/assets\//g, `"${basePath}/assets/`);
        fs.writeFileSync(filePath, content, 'utf-8');
      }
    }
    console.log('[build-web] Patched JS bundle asset paths');
  }
}

if (isVercel) {
  // Use Vercel Build Output API v3 - guaranteed to be served as a static site
  const vercelOutput = path.join(workspaceRoot, '.vercel', 'output');
  const staticDir = path.join(vercelOutput, 'static');

  fs.mkdirSync(staticDir, { recursive: true });

  function copyDirSync(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        copyDirSync(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  copyDirSync(dist, staticDir);

  fs.writeFileSync(
    path.join(vercelOutput, 'config.json'),
    JSON.stringify({
      version: 3,
      routes: [
        { handle: 'filesystem' },
        { src: '/(.*)', dest: '/index.html' }
      ]
    }, null, 2)
  );

  console.log('[build-web] Created .vercel/output/ for Vercel Build Output API v3');
}

console.log('[build-web] Done.');
