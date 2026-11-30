// Takes the screenshots and screen recordings out of an end-to-end test result (.xcresult) and puts them in
// docs/e2e/<device>/<route>/ with readable names ("01 Inlogscherm.png", "video.mp4"). Prints one JSON object with what
// passed, for docs/e2e/results.json. Used by ios/scripts/e2e-tests.sh.
//
//   node ios/scripts/e2e-export.mjs <result.xcresult> <out-dir> <device> [video.mp4]
//   node ios/scripts/e2e-export.mjs --summary <runs.json> <results.json>   one file with every route per device
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (process.argv[2] === '--summary') {
  const runs = JSON.parse(readFileSync(process.argv[3], 'utf8'))
  const byDevice = new Map()
  for (const run of runs) {
    const entry = byDevice.get(run.device) ?? { ...run, routes: [] }
    entry.routes.push(...run.routes)
    byDevice.set(run.device, entry)
  }
  writeFileSync(process.argv[4], JSON.stringify([...byDevice.values()], null, 2) + '\n')
  process.exit(0)
}

const [result, out, device, recording] = process.argv.slice(2)
const work = mkdtempSync(join(tmpdir(), 'pave-e2e-export-'))
execFileSync('xcrun', ['xcresulttool', 'export', 'attachments', '--path', result, '--output-path', work], { stdio: 'ignore' })
const manifest = JSON.parse(readFileSync(join(work, 'manifest.json'), 'utf8'))
const tests = JSON.parse(execFileSync('xcrun', ['xcresulttool', 'get', 'test-results', 'tests', '--path', result], { encoding: 'utf8' }))

// Every test case with its result and how long it took.
const cases = []
const walk = (node) => {
  if (node.nodeType === 'Test Case') cases.push(node)
  for (const child of node.children ?? []) walk(child)
}
tests.testNodes.forEach(walk)
const deviceInfo = tests.devices?.[0] ?? {}

const routes = []
for (const test of manifest) {
  const [suite, method] = test.testIdentifier.split('/')
  const folder = join(out, suite)
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  const steps = []
  let video = null
  for (const attachment of test.attachments) {
    const name = attachment.suggestedHumanReadableName ?? ''
    const file = join(work, attachment.exportedFileName)
    // Our steps are named "01 Inlogscherm"; Xcode adds "_0_<id>.png".
    const step = name.match(/^(\d\d .+?)_\d+_[0-9A-F-]+\.png$/)
    if (step) {
      // 1000 pixels high, as JPEG: sharp enough to read, small enough for the repository.
      try {
        execFileSync('sips', ['-Z', '1000', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', file, '--out', join(folder, `${step[1]}.jpg`)], { stdio: 'ignore' })
      } catch {
        cpSync(file, join(folder, `${step[1]}.png`))
      }
      steps.push(step[1])
    } else if (attachment.exportedFileName.endsWith('.mp4') && !video) {
      // Smaller and playable everywhere: 720 pixels high, H.264.
      video = join(folder, 'video.mp4')
      try {
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', 'scale=-2:720', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', video])
      } catch {
        cpSync(file, video)
      }
    }
  }
  // The recording made around this route by e2e-tests.sh, when Xcode kept none of its own.
  if (!video && recording && existsSync(recording) && statSync(recording).size > 0) {
    video = join(folder, 'video.mp4')
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', recording, '-vf', 'scale=-2:720', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', video])
    } catch {
      cpSync(recording, video)
    }
  }
  const outcome = cases.find((c) => c.nodeIdentifier === test.testIdentifier)
  routes.push({
    route: suite,
    test: method,
    result: outcome?.result ?? 'Unknown',
    seconds: Math.round(outcome?.durationInSeconds ?? 0),
    steps: steps.sort(),
    video: video && existsSync(video) ? `${device}/${suite}/video.mp4` : null,
  })
}
rmSync(work, { recursive: true, force: true })
process.stdout.write(JSON.stringify({ device, model: deviceInfo.modelName, os: deviceInfo.osVersion, date: new Date().toISOString(), routes }))
