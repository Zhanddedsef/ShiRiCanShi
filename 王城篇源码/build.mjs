import fs from 'node:fs'
import { build } from 'esbuild'
fs.mkdirSync('实机截图', { recursive: true })
let r = await build({
  entryPoints: ['main.js'],
  bundle: true,
  loader: { '.jpg': 'dataurl' },
  write: false,
  metafile: true,
  minify: true,
  format: 'iife',
  define: { TEST: String(process.argv.includes('--test')) },
})
if (Object.keys(r.metafile.inputs).some((f) => /\.wav$|dialogue\.js$/i.test(f)))
  throw Error('Unexpected voice track')
let html = fs
  .readFileSync('ui.html', 'utf8')
  .replace('MUSIC', () => fs.readFileSync('music/requiem.mp3').toString('base64'))
  .replace('CROWN_TRACK', () => fs.readFileSync('music/crown.mp3').toString('base64'))
  .replace('LEGION_TRACK', () => fs.readFileSync('music/legion.mp3').toString('base64'))
  .replace('/*GAME*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script'))
html += '\n<!-- Three.js\n' + fs.readFileSync('node_modules/three/LICENSE', 'utf8') + '\n-->'
fs.writeFileSync(process.argv.includes('--test') ? 'test.html' : '../蚀日残誓·王城篇.html', html)
