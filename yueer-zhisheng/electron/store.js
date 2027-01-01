const { app } = require('electron');
const { join } = require('path');
const { readFileSync, writeFileSync, mkdirSync } = require('fs');

/**
 * Tiny JSON persistence in userData. Settings that belong to the UI live in
 * localStorage; this file only holds window bounds, proxy and tray state, so
 * it can be read before the renderer exists.
 */
class JsonStore {
  constructor(fileName = 'config.json') {
    this.file = join(app.getPath('userData'), fileName);
    this.data = {};
    try {
      this.data = JSON.parse(readFileSync(this.file, 'utf8')) || {};
    } catch {
      this.data = {};
    }
  }

  get(key, fallback) {
    return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : fallback;
  }

  set(key, value) {
    this.data[key] = value;
    this.save();
  }

  save() {
    try {
      mkdirSync(app.getPath('userData'), { recursive: true });
      writeFileSync(this.file, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.warn('[listen-lite] failed to persist config', error);
    }
  }
}

module.exports = { JsonStore };
