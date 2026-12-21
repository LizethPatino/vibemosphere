// Runs the drawings in demo-source/ through the local server and saves the
// readings for demo mode. Start the server first: npm run server
//
//   npm run capture:demo
//   npm run capture:demo -- --redo dream-keeper
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(clientDir, 'demo-source');
const imageDir = path.join(clientDir, 'public/demo');
const readingsPath = path.join(clientDir, 'src/demo/readings.json');
const API_URL = process.env.VITE_API_URL ?? 'http://localhost:3001';

const REFINEMENTS = ['Deeper', 'More hopeful'];
const INSIGHT_TAGS = {
  bright: ['joyful', 'playful', 'hopeful'],
  restless: ['restless', 'tense', 'anxious'],
  tired: ['weary', 'melancholic', 'subdued'],
  gentle: ['tender', 'peaceful', 'content'],
};

const { values: args } = parseArgs({ options: { redo: { type: 'string', multiple: true } } });

async function post(endpoint, body) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${endpoint} answered ${response.status}: ${data.error ?? 'unknown error'}`);
  }
  return data;
}

async function captureDrawing(file, id) {
  const source = sharp(path.join(sourceDir, file))
    .rotate()
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' });
  await source.clone().webp({ quality: 85 }).toFile(path.join(imageDir, `${id}.webp`));
  const jpeg = await source.clone().jpeg({ quality: 90 }).toBuffer();
  const image = `data:image/jpeg;base64,${jpeg.toString('base64')}`;

  const reading = await post('/api/analyze', { image });
  console.log(`  "${reading.stamp.title}" · ${reading.stamp.moodTags.join(', ')}`);

  const refinements = {};
  for (const refinement of REFINEMENTS) {
    refinements[refinement] = await post('/api/refine', {
      image,
      currentVibe: reading,
      refinement,
    });
    console.log(`  ${refinement}: "${refinements[refinement].stamp.title}"`);
  }

  return { id, image: `/demo/${id}.webp`, alt: id.replaceAll('-', ' '), reading, refinements };
}

async function main() {
  if (!existsSync(sourceDir)) {
    throw new Error(`Create ${sourceDir} and put your drawings in it first.`);
  }
  await mkdir(imageDir, { recursive: true });

  const content = JSON.parse(await readFile(readingsPath, 'utf8'));
  const save = () => writeFile(readingsPath, `${JSON.stringify(content, null, 2)}\n`);

  const files = (await readdir(sourceDir)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
  for (const file of files) {
    const id = path.parse(file).name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const index = content.drawings.findIndex((d) => d.id === id);
    if (index >= 0 && !args.redo?.includes(id)) {
      console.log(`${id}: already saved, skipping`);
      continue;
    }

    console.log(`${id}: reading…`);
    const drawing = await captureDrawing(file, id);
    if (index >= 0) content.drawings[index] = { ...drawing, alt: content.drawings[index].alt };
    else content.drawings.push(drawing);
    await save();
  }

  for (const [quadrant, moodTags] of Object.entries(INSIGHT_TAGS)) {
    if (content.insights[quadrant]) continue;
    const { insight } = await post('/api/insight', { moodTags, periodKind: 'week' });
    content.insights[quadrant] = insight;
    await save();
  }

  console.log(`\nDone. Review the readings in ${path.relative(process.cwd(), readingsPath)}.`);
}

main().catch((error) => {
  console.error(`\n${error.message}\nWhat was already saved is kept. Run the command again to continue.`);
  process.exitCode = 1;
});
