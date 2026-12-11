const { readFileSync, readdirSync, rmSync, mkdtempSync } = require('fs')
const { tmpdir } = require('os')
const { join } = require('path')
const { execFileSync } = require('child_process')

// Sandbox dos globals do JSVM para checar sintaxe dos hooks com node --check
const dir = mkdtempSync(join(tmpdir(), 'jsvm-'))
const globals = `
const routerAdd = () => {};
const $app = { findRecordById(){}, findFirstRecordByFilter(){}, save(){}, runInTransaction(f){f($app)} };
const $security = { randomString: () => 'x' };
const $os = { getenv: () => '' };
const $http = { send: () => ({ statusCode: 200 }) };
const Record = class { set(){} };
const $templates = {};
`
let failed = 0
for (const f of readdirSync('pocketbase/hooks')) {
  if (!f.endsWith('.js')) continue
  const src = readFileSync(join('pocketbase/hooks', f), 'utf8')
  const out = join(dir, f)
  require('fs').writeFileSync(out, globals + src)
  try {
    execFileSync(process.execPath, ['--check', out], { stdio: 'pipe' })
  } catch (err) {
    failed++
    console.error('SINTAXE FAIL:', f)
    console.error(err.stderr.toString().split('\n').slice(0, 6).join('\n'))
  }
}
rmSync(dir, { recursive: true, force: true })
if (failed) {
  console.error(failed + ' arquivo(s) com erro de sintaxe')
  process.exit(1)
}
console.log('OK: todos os hooks passam em node --check')
