import { execFileSync } from 'node:child_process'

if (process.env.RENDER === 'true') {
  const options = {
    cwd: new URL('../../client/', import.meta.url),
    stdio: 'inherit',
    env: { ...process.env, VITE_API_URL: '/api' },
  }
  execFileSync('npm', ['ci', '--include=dev'], options)
  execFileSync('npm', ['run', 'build'], options)
}
