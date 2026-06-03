await Bun.$`rm -rf dist`;

const result = await Bun.build({
  entrypoints: [
    "src/background.ts",
    "src/popup.html",
  ],
  outdir: "dist",
  target: "browser",
});

console.table(result.outputs.map(o => ({
  path: o.path.replace(`${import.meta.dirname}/`, ""),
  size: `${(o.size / 1024).toFixed(1)}KB`,
  // type: o.type,
})))

// Copy static files to dist
await Bun.$`cp src/manifest.json dist/manifest.json`;
await Bun.$`mkdir -p dist/icons && cp src/icons/icon{16,32,48,128}.png dist/icons/`;
console.log("Copied static files to dist/");
