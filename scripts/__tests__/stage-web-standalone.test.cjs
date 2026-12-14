const assert = require('node:assert/strict')
const { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { overlayStandalonePackage } = require('../stage-web-standalone.cjs')

test('materializes a scoped Turbopack external for npm packing', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'gsd-web-external-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))

  const source = join(temp, 'source')
  const target = join(temp, 'standalone')
  const aliases = join(target, '.next', 'node_modules', '@opengsd')
  const hashedAlias = join(aliases, 'gsd-web-runtime-testhash')

  mkdirSync(source)
  writeFileSync(join(source, 'index.cjs'), 'module.exports = "fixture"\n')
  mkdirSync(aliases, { recursive: true })
  symlinkSync(source, hashedAlias, 'junction')

  overlayStandalonePackage(target, '@opengsd/gsd-web-runtime', source)

  const direct = join(target, 'node_modules', '@opengsd', 'gsd-web-runtime')
  assert.equal(lstatSync(hashedAlias).isSymbolicLink(), false)
  assert.equal(readFileSync(join(hashedAlias, 'index.cjs'), 'utf8'), 'module.exports = "fixture"\n')
  assert.equal(readFileSync(join(direct, 'index.cjs'), 'utf8'), 'module.exports = "fixture"\n')
})
