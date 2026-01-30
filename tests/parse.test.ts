import { test } from 'node:test'
import assert from 'node:assert'
import { parseFileArg } from '../src/files.ts'

test('parseFileArg: file without range', () => {
  const result = parseFileArg('file.txt')
  assert.deepStrictEqual(result, { file: 'file.txt' })
})

test('parseFileArg: single line :N', () => {
  const result = parseFileArg('file.txt:50')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 50, end: 50 })
})

test('parseFileArg: range :N-M', () => {
  const result = parseFileArg('file.txt:1-100')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 1, end: 100 })
})

test('parseFileArg: to end :N-', () => {
  const result = parseFileArg('file.txt:50-')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 50, end: undefined })
})

test('parseFileArg: from start :-M', () => {
  const result = parseFileArg('file.txt:-50')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 1, end: 50 })
})

test('parseFileArg: colon in filename (no valid range)', () => {
  const result = parseFileArg('foo:bar.txt')
  assert.deepStrictEqual(result, { file: 'foo:bar.txt' })
})

test('parseFileArg: empty string', () => {
  const result = parseFileArg('')
  assert.deepStrictEqual(result, { file: '' })
})

test('parseFileArg: just colon', () => {
  const result = parseFileArg(':')
  assert.deepStrictEqual(result, { file: ':' })
})

test('parseFileArg: double colon', () => {
  const result = parseFileArg('::')
  assert.deepStrictEqual(result, { file: '::' })
})

test('parseFileArg: path with directory', () => {
  const result = parseFileArg('path/to/file.txt:10-20')
  assert.deepStrictEqual(result, { file: 'path/to/file.txt', start: 10, end: 20 })
})

// Edge cases for line 0 (invalid since lines are 1-based)
test('parseFileArg: line 0 treated as filename', () => {
  const result = parseFileArg('file.txt:0')
  assert.deepStrictEqual(result, { file: 'file.txt:0' })
})

test('parseFileArg: range starting at 0 treated as filename', () => {
  const result = parseFileArg('file.txt:0-10')
  assert.deepStrictEqual(result, { file: 'file.txt:0-10' })
})

// Inverted ranges should normalize (swap start/end)
test('parseFileArg: inverted range normalizes', () => {
  const result = parseFileArg('file.txt:10-5')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 5, end: 10 })
})
