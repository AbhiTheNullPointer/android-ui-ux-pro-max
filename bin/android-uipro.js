#!/usr/bin/env node
import { main } from '../src/cli.mjs';

const major = Number(process.versions.node.split('.')[0]);
if (major < 18) {
  console.error(`android-uipro requires Node.js 18 or newer (found ${process.versions.node}).`);
  process.exit(1);
}
main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (err) => { console.error(`Error: ${err.message}`); process.exitCode = 1; });
