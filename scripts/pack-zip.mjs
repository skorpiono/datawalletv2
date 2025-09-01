#!/usr/bin/env node
import { createWriteStream } from 'fs';
import { resolve } from 'path';
import archiver from 'archiver';

// Packs the entire project directory into a single zip.  The CI
// pipeline invokes this script to produce the final distributable.
async function pack() {
  const outPath = resolve(process.cwd(), 'contextghost-supabase.zip');
  const output = createWriteStream(outPath);
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(output);
  archive.directory('contextghost-supabase', false);
  await archive.finalize();
  console.log(`Created ${outPath}`);
}

pack().catch((err) => {
  console.error(err);
  process.exit(1);
});