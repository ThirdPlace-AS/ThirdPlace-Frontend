/* global __dirname */
// Loads the fixtures' experiences in plain Node (scripts/build-map-cards.js):
// TypeScript through sucrase, `@/` through the tsconfig alias, and every
// bundled photo `require()` as its file path, so a script can read which
// photos each experience shows.
const fs = require("fs");
const Module = require("module");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = path.join(ROOT, "src");

function loadExperiences() {
  const { transform } = require("sucrase");
  const resolve = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, ...rest) {
    const req = request.startsWith("@/")
      ? path.join(SRC, request.slice(2))
      : request;
    return resolve.call(this, req, parent, ...rest);
  };
  const ts = (m, filename) => {
    const code = transform(fs.readFileSync(filename, "utf8"), {
      transforms: ["typescript", "imports", "jsx"],
      filePath: filename,
    }).code;
    m._compile(code, filename);
  };
  Module._extensions[".ts"] = ts;
  Module._extensions[".tsx"] = ts;
  for (const ext of [".webp", ".png", ".jpg"])
    Module._extensions[ext] = (m, filename) => {
      m.exports = filename;
    };
  const { experiences } = require(path.join(SRC, "fixtures", "index.ts"));
  return experiences.map((e) => ({ id: e.id, photos: e.photos }));
}

module.exports = { loadExperiences, ROOT };
