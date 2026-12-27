// core.js is core.ts with the types removed, by the function built into Node 24. No packages.
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

export const built = () => '// Built from src/core.ts by build.mjs. Edit that file, not this one.\n' +
  stripTypeScriptTypes(readFileSync(new URL('src/core.ts', import.meta.url), 'utf8'), { mode: 'strip' })
    .replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');

if (import.meta.main) writeFileSync(new URL('core.js', import.meta.url), built());
