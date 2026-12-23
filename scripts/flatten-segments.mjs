// Next 16 on Windows writes its prefetch files as folders (__next.app/editor/__PAGE__.txt),
// but the browser asks for one dotted name (__next.app.editor.__PAGE__.txt).
// This renames them after the build. On Linux there is nothing to do.
import { readdir, rename, rm } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(directory, entry.name);
    if (!entry.name.startsWith('__next.')) {
      await walk(path);
      continue;
    }
    for (const file of await readdir(path, { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue;
      const source = join(file.parentPath, file.name);
      await rename(source, join(directory, `${entry.name}.${relative(path, source).split(sep).join('.')}`));
    }
    await rm(path, { recursive: true });
  }
}

await walk(join(import.meta.dirname, '..', 'out'));
