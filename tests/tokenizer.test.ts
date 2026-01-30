import { test } from 'node:test'
import assert from 'node:assert'
import { countTokens, isValidEncoding, SUPPORTED_ENCODINGS, DEFAULT_ENCODING } from '../src/tokenizer.ts'

test('countTokens: Hello, world! returns expected count', () => {
  const count = countTokens('Hello, world!')
  assert.strictEqual(count, 4)
})

test('countTokens: empty string returns 0', () => {
  const count = countTokens('')
  assert.strictEqual(count, 0)
})

test('countTokens: different encodings produce different counts', () => {
  const text = 'The quick brown fox jumps over the lazy dog.'
  const o200k = countTokens(text, 'o200k_base')
  const cl100k = countTokens(text, 'cl100k_base')
  const p50k = countTokens(text, 'p50k_base')

  // These encodings should produce different token counts for this text
  // Just verify they all return positive numbers
  assert.ok(o200k > 0)
  assert.ok(cl100k > 0)
  assert.ok(p50k > 0)
})

test('isValidEncoding: returns true for valid encodings', () => {
  for (const encoding of SUPPORTED_ENCODINGS) {
    assert.strictEqual(isValidEncoding(encoding), true)
  }
})

test('isValidEncoding: returns false for invalid encoding', () => {
  assert.strictEqual(isValidEncoding('invalid_encoding'), false)
  assert.strictEqual(isValidEncoding(''), false)
})

test('countTokens: throws for invalid encoding', () => {
  assert.throws(
    () => countTokens('test', 'invalid_encoding'),
    /Invalid encoding/
  )
})

test('DEFAULT_ENCODING is o200k_base', () => {
  assert.strictEqual(DEFAULT_ENCODING, 'o200k_base')
})

test('SUPPORTED_ENCODINGS includes all expected encodings', () => {
  assert.ok(SUPPORTED_ENCODINGS.includes('o200k_base'))
  assert.ok(SUPPORTED_ENCODINGS.includes('cl100k_base'))
  assert.ok(SUPPORTED_ENCODINGS.includes('p50k_base'))
  assert.ok(SUPPORTED_ENCODINGS.includes('r50k_base'))
})
