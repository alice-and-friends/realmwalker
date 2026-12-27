const major = Number(process.versions.node.split('.')[0]);

if (major < 22) {
  console.error(`Storybook needs Node 22 or newer; this shell is using ${process.version}. Run "nvm use 22" and try again.`);
  process.exit(1);
}
