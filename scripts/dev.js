import { spawn } from 'node:child_process'

const processes = [
  spawn('vite', [], { stdio: 'inherit', shell: true }),
  spawn(process.execPath, ['server/imageServer.js'], { stdio: 'inherit' }),
]

let shuttingDown = false

function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  processes.forEach(child => child.kill('SIGTERM'))
  process.exit(code)
}

processes.forEach(child => {
  child.on('exit', code => {
    if (!shuttingDown && code !== 0) shutdown(code || 1)
  })
})

process.on('SIGINT', () => shutdown())
process.on('SIGTERM', () => shutdown())
