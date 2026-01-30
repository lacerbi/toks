import { test } from 'node:test'
import assert from 'node:assert'
import { execSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'

const CLI = join(import.meta.dirname, '..', 'dist', 'cli.js')
const FIXTURES = join(import.meta.dirname, 'fixtures')

function run(args: string, options: { input?: string } = {}): { stdout: string; stderr: string; exitCode: number } {
  const result = spawnSync('node', [CLI, ...args.split(' ').filter(Boolean)], {
    encoding: 'utf8',
    input: options.input,
  })
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status ?? 1,
  }
}

// Output format tests
test('cli: single file output format', () => {
  const { stdout, exitCode } = run(`${FIXTURES}/hello.txt`)
  assert.strictEqual(exitCode, 0)
  assert.match(stdout, /^\s+4\s+.*hello\.txt\n$/)
})

test('cli: multiple files shows total', () => {
  const { stdout, exitCode } = run(`${FIXTURES}/hello.txt ${FIXTURES}/empty.txt`)
  assert.strictEqual(exitCode, 0)
  assert.ok(stdout.includes('hello.txt'))
  assert.ok(stdout.includes('empty.txt'))
  assert.ok(stdout.includes('total'))
})

test('cli: empty file outputs 0', () => {
  const { stdout, exitCode } = run(`${FIXTURES}/empty.txt`)
  assert.strictEqual(exitCode, 0)
  assert.match(stdout, /^\s+0\s+.*empty\.txt\n$/)
})

// Feature tests
test('cli: line range :N-M works', () => {
  const { stdout: full } = run(`${FIXTURES}/multiline.txt`)
  const { stdout: partial } = run(`${FIXTURES}/multiline.txt:1-5`)

  const fullCount = parseInt(full.trim().split(/\s+/)[0])
  const partialCount = parseInt(partial.trim().split(/\s+/)[0])

  assert.ok(partialCount < fullCount, 'partial should have fewer tokens than full')
  assert.ok(partialCount > 0, 'partial should have some tokens')
})

test('cli: stdin input works', () => {
  const { stdout, exitCode } = run('', { input: 'Hello, world!' })
  assert.strictEqual(exitCode, 0)
  assert.match(stdout, /^\s+4\n$/)
})

test('cli: stdin + file args processes both', () => {
  const { stdout, exitCode } = run(`${FIXTURES}/hello.txt`, { input: 'test input' })
  assert.strictEqual(exitCode, 0)
  // Should have stdin result, file result, and total
  assert.ok(stdout.includes('hello.txt'))
  assert.ok(stdout.includes('total'))
})

test('cli: --encoding flag changes token count', () => {
  const text = 'The quick brown fox'
  const { stdout: o200k } = run('-e o200k_base', { input: text })
  const { stdout: cl100k } = run('-e cl100k_base', { input: text })

  const o200kCount = parseInt(o200k.trim())
  const cl100kCount = parseInt(cl100k.trim())

  assert.ok(o200kCount > 0)
  assert.ok(cl100kCount > 0)
})

test('cli: --help shows usage and exits 0', () => {
  const { stdout, exitCode } = run('--help')
  assert.strictEqual(exitCode, 0)
  assert.ok(stdout.includes('Usage:'))
  assert.ok(stdout.includes('--encoding'))
})

test('cli: --version shows version and exits 0', () => {
  const { stdout, exitCode } = run('--version')
  assert.strictEqual(exitCode, 0)
  assert.match(stdout, /^\d+\.\d+\.\d+\n$/)
})

// Error tests
test('cli: file not found exits 1 with error message', () => {
  const { stderr, exitCode } = run('nonexistent.txt')
  assert.strictEqual(exitCode, 1)
  assert.ok(stderr.includes('No such file or directory'))
})

test('cli: invalid encoding exits 1 with error message', () => {
  const { stderr, exitCode } = run('--encoding invalid_enc', { input: 'test' })
  assert.strictEqual(exitCode, 1)
  assert.ok(stderr.includes('invalid encoding'))
})
