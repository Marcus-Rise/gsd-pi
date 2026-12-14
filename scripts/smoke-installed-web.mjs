import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

async function assertInstalledWebHost(packageRoot) {
  const fixture = mkdtempSync(join(tmpdir(), 'gsd-installed-web-'))
  const project = join(fixture, 'project')
  const agentDir = join(fixture, 'agent')
  const sessionsDir = join(fixture, 'sessions')
  const completedAt = '2026-01-01T00:00:00.000Z'
  let child
  let childDone

  try {
    for (const dir of [project, agentDir, sessionsDir]) mkdirSync(dir)
    process.env.GSD_HOME = fixture
    process.env.GSD_CODING_AGENT_DIR = agentDir
    writeFileSync(join(agentDir, 'onboarding.json'), JSON.stringify({
      version: 1, flowVersion: 1, completedAt, completedSteps: ['fixture'], skippedSteps: [],
    }))
    execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: project })
    execFileSync('git', ['-c', 'user.name=Smoke test', '-c', 'user.email=smoke@example.invalid',
      'commit', '--allow-empty', '-qm', 'fixture'], { cwd: project })
    writeFileSync(join(project, 'untracked.txt'), 'fixture')

    const { launchWebMode } = await import(pathToFileURL(join(packageRoot, 'dist', 'web-mode.js')).href)
    let token
    const status = await launchWebMode(
      { packageRoot, cwd: project, projectSessionsDir: sessionsDir, agentDir, host: '127.0.0.1' },
      {
        env: {
          ...process.env,
          GSD_WEB_NO_AUTH: '0',
          NODE_PATH: '',
        },
        pidFilePath: join(fixture, 'web.pid'),
        registryPath: join(fixture, 'web-instances.json'),
        hostLogDir: fixture,
        stderr: { write() {} },
        openBrowser(url) {
          token = new URLSearchParams(new URL(url).hash.slice(1)).get('token')
        },
        spawn(...args) {
          child = spawn(...args)
          childDone = new Promise(resolve => child.once('close', resolve))
          return child
        },
      },
    )
    assert.ok(status.ok, status.failureReason)
    assert.equal(status.hostKind, 'packaged-standalone')
    assert.ok(token, 'The installed web host did not produce an auth token')

    const request = async (path, options = {}) => {
      const response = await fetch(new URL(path, status.url), {
        ...options,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        signal: AbortSignal.timeout(15_000),
      })
      const body = await response.text()
      assert.equal(response.status, 200, `${path}: ${body.slice(0, 1000)}`)
      return body
    }

    assert.ok((await request('/')).includes('<html'))
    const boot = JSON.parse(await request('/api/boot'))
    assert.equal(boot.onboarding.completionRecord.completedAt, completedAt)
    assert.deepEqual(boot.onboarding.completionRecord.completedSteps, ['fixture'])
    const git = JSON.parse(await request('/api/git'))
    assert.equal(git.branch, 'main')
    assert.ok(git.changedFiles.some(file => file.path === 'untracked.txt'))

    const session = JSON.parse(await request('/api/terminal/sessions', {
      method: 'POST',
      body: JSON.stringify(process.platform === 'win32' ? {} : { command: '/bin/sh' }),
    }))
    assert.ok(session.id, 'The installed web host did not create a PTY')
    const stopped = JSON.parse(await request(`/api/terminal/sessions?id=${encodeURIComponent(session.id)}`, { method: 'DELETE' }))
    assert.equal(stopped.ok, true)
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) {
      child.kill()
      const forceStop = setTimeout(() => child.kill('SIGKILL'), 5_000)
      try {
        await childDone
      } finally {
        clearTimeout(forceStop)
      }
    }
    rmSync(fixture, { recursive: true, force: true, maxRetries: 3 })
  }
}

await assertInstalledWebHost(process.argv[2])
