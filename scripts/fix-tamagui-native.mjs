import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Tamagui 1.132.14 references an undeclared variable in its native SSR hook.
for (const format of ['cjs', 'esm']) {
  const file = resolve('node_modules/@tamagui/use-did-finish-ssr/dist', format, 'index.native.js');
  const source = readFileSync(file, 'utf8');
  const broken = 'return value != null ? value : !0;';
  const fixed = 'return true;';
  if (source.includes(broken)) {
    writeFileSync(file, source.replace(broken, fixed));
  } else if (!source.includes(fixed)) {
    throw new Error(`Unexpected Tamagui native implementation: ${file}`);
  }
}
