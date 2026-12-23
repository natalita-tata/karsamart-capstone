import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const serverDir = path.resolve(process.cwd(), 'Server');

function collectJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      results.push(full);
    }
  }
  return results;
}

const files = collectJsFiles(serverDir);
let failed = 0;

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    console.log(`OK  ${path.relative(process.cwd(), file)}`);
  } catch (err) {
    failed += 1;
    console.error(`ERR ${path.relative(process.cwd(), file)}`);
    console.error(err.stderr?.toString() || err.message);
  }
}

if (failed > 0) {
  console.error(`\nDitemukan ${failed} file dengan error syntax.`);
  process.exit(1);
}
console.log(`\nSemua ${files.length} file Server lolos pengecekan syntax.`);
