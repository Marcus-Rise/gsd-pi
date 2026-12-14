#!/usr/bin/env node
const { execFileSync } = require('node:child_process')
const { existsSync } = require('node:fs')
const { join, resolve } = require('node:path')
const { isDistResourcesStale } = require('./ensure-workspace-builds.cjs')

const root = resolve(__dirname, '..')
const gsdResources = join(root, 'dist', 'resources', 'extensions', 'gsd')
const runtimeConfig = join(root, 'web', 'runtime', 'tsconfig.json')
const options = { cwd: root, stdio: 'inherit' }

if (!existsSync(join(gsdResources, 'onboarding-state.js')) ||
    !existsSync(join(gsdResources, 'native-git-bridge.js')) ||
    isDistResourcesStale(root)) {
  execFileSync(process.execPath, [join(__dirname, 'copy-resources.cjs')], options)
}

execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', runtimeConfig], options)
