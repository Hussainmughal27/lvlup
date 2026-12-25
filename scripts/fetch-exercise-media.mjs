// Only reviewed Everkinetic files may enter public/. Never infer a guide from a name.
// Greg Priday, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const revision = '446bb9a3d0c3beb6b84f7c9d77dfc8af707a2ab6';
const source = 'https://raw.githubusercontent.com/everkinetic/data/' + revision;
const readJson = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const args = process.argv.slice(2);

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status + ' ' + url);
  return response;
}

async function main() {
  if (args.includes('--find')) {
    const words = args.slice(args.indexOf('--find') + 1).join(' ').toLowerCase().split(/\s+/);
    const catalog = await (await get(source + '/exercises.json')).json();
    for (const { title, name, id_num } of catalog) {
      const text = (title + ' ' + name).toLowerCase();
      if (words.every(word => text.includes(word))) console.log(id_num, title);
    }
    return;
  }

  const check = args.includes('--check');
  const exercises = await readJson('src/data/exercises.json');
  const approved = await readJson('scripts/media-map.json');
  const manifest = 'src/data/exercise-media.json';
  const media = await readJson(manifest);
  const ids = new Set(exercises.map(ex => ex.id));
  for (const id of [...Object.keys(approved), ...Object.keys(media)]) {
    if (!ids.has(id)) throw new Error('Unknown exercise ' + id);
  }

  const files = new Set();
  for (const id of ids) {
    if (!media[id]?.instructions?.length) throw new Error('Missing guide for ' + id);
    const frames = (approved[id] ?? []).map(name => {
      if (!/^\d{4}-(relaxation|tension)\.png$/.test(name)) throw new Error('Invalid file ' + name);
      files.add(name);
      return '/media/exercises/' + name;
    });
    if (check && JSON.stringify(media[id].frames) !== JSON.stringify(frames)) {
      throw new Error('Unreviewed frames for ' + id);
    }
    media[id].frames = frames;
  }

  const dir = path.join(root, 'public/media/exercises');
  if (!check) await mkdir(dir, { recursive: true });
  for (const name of files) {
    const dest = path.join(dir, name);
    const exists = await access(dest).then(() => true, () => false);
    if (check && !exists) throw new Error('Missing image ' + name);
    if (check || (exists && !args.includes('--force'))) continue;
    const image = await get(source + '/dist/png/' + name);
    await writeFile(dest, new Uint8Array(await image.arrayBuffer()));
  }
  if (!check) await writeFile(path.join(root, manifest), JSON.stringify(media, null, 2) + '\n');
  console.log(ids.size, 'guides,', files.size, 'licensed illustrations');
}

await main();
