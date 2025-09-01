#!/usr/bin/env node
// Build the extension using WXT programmatically.  This script can be
// invoked from CI or manually.  It assumes dependencies have been
// installed.
import { build } from 'wxt/node';

async function main() {
  try {
    await build();
    console.log('Extension built successfully');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();