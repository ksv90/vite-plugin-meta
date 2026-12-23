import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

export const resolvePackageAssets = async (root: string, publicDir: string, groups: readonly string[]) => {
  const resolve = createRequire(path.join(root, 'package.json')).resolve;
  const assets = new Map<string, string>();
  for (const group of groups) {
    const match = /^((?:@[\w-]+\/)?[\w-][\w.-]*)\/([\w-][\w.-]*)$/.exec(group);
    if (!match) throw new Error(`Invalid package asset group: ${group}`);
    const [, name, folder] = match;
    const directory = path.join(path.dirname(resolve(`${name}/package.json`)), 'assets', folder);
    const entries = await readdir(directory, { recursive: true, withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.png')) continue;
      const source = path.join(entry.parentPath, entry.name);
      const key = `packages/${group}/${path.relative(directory, source).split(path.sep).join('/')}`;
      if (existsSync(path.join(publicDir, key))) throw new Error(`Package asset conflicts with public file: ${key}`);
      assets.set(key, source);
    }
  }
  return assets;
};
