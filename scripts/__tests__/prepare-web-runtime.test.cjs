const assert = require('node:assert/strict')
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { spawnSync } = require('node:child_process')
const { test } = require('node:test')

test('a clean web launch prepares the compiled CLI resources', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'gsd-prepare-web-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const scripts = join(root, 'scripts')
  mkdirSync(scripts)
  copyFileSync(require.resolve('../prepare-web-runtime.cjs'), join(scripts, 'prepare-web-runtime.cjs'))
  copyFileSync(require.resolve('../ensure-workspace-builds.cjs'), join(scripts, 'ensure-workspace-builds.cjs'))

  writeFileSync(join(scripts, 'copy-resources.cjs'), `
    const { mkdirSync, writeFileSync } = require('node:fs');
    mkdirSync('dist/resources/extensions/gsd', { recursive: true });
    writeFileSync('dist/resources/extensions/gsd/onboarding-state.js', 'onboarding');
    writeFileSync('dist/resources/extensions/gsd/native-git-bridge.js', 'git');
  `)
  const result = spawnSync(process.execPath, [join(scripts, 'prepare-web-runtime.cjs')], {
    cwd: tmpdir(),
    encoding: 'utf8',
    timeout: 15_000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(join(root, 'dist/resources/extensions/gsd/native-git-bridge.js'), 'utf8'), 'git')
  assert.equal(readFileSync(join(root, 'dist/resources/extensions/gsd/onboarding-state.js'), 'utf8'), 'onboarding')
})
