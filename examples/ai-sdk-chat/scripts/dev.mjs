// Starts the API server and Vite together, with no extra dependency.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const rootDir = fileURLToPath(root)

const children = [
  spawn(process.execPath, [fileURLToPath(new URL('server/index.mjs', root))], {
    cwd: rootDir,
    stdio: 'inherit',
  }),
  spawn(process.execPath, [fileURLToPath(new URL('node_modules/vite/bin/vite.js', root))], {
    cwd: rootDir,
    stdio: 'inherit',
  }),
]

let stopping = false
function stop(signal = 'SIGTERM') {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode === null) child.kill(signal)
  }
}

process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))
for (const child of children) {
  child.on('exit', (code) => {
    if (!stopping) {
      stop()
      process.exitCode = code ?? 1
    }
  })
}
