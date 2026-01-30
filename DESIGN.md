# toks - Token Counter CLI

A minimal CLI tool that counts tokens in files, similar to `wc` but for LLM tokens.

## Usage

```bash
# Count tokens in files
toks file1.txt file2.txt

# With line ranges
toks file.txt:1-100      # lines 1-100
toks file.txt:50         # line 50 only
toks file.txt:50-        # line 50 to end
toks file.txt:-50        # first 50 lines

# From stdin
echo "hello world" | toks
cat file.txt | toks

# Change tokenizer encoding
toks --encoding cl100k_base file.txt
toks -e o200k_base file.txt
```

## Output Format

Tabular output like `wc`:

```
    1234  file1.txt
    5678  file2.txt
    6912  total
```

Single file (no total line):

```
    1234  file.txt
```

Stdin:

```
    42
```

## CLI Options

| Flag | Description |
|------|-------------|
| `-e, --encoding <name>` | Tokenizer encoding (default: `o200k_base` for GPT-4o/GPT-5) |
| `-h, --help` | Show help |
| `-v, --version` | Show version |

### Supported Encodings

- `o200k_base` — GPT-4o, GPT-5, o1, o3, o4 (default)
- `cl100k_base` — GPT-4, GPT-3.5-turbo
- `p50k_base` — Codex models
- `r50k_base` — GPT-3 (davinci)

## Error Handling

### Exit Codes

- `0` — Success
- `1` — Error (file not found, permission denied, invalid encoding, etc.)

### Behavior

| Scenario | Behavior |
|----------|----------|
| File not found | Print `toks: <file>: No such file or directory` to stderr, exit 1 |
| Permission denied | Print `toks: <file>: Permission denied` to stderr, exit 1 |
| Invalid encoding | Print `toks: invalid encoding '<name>'` + list valid encodings, exit 1 |
| Empty file | Output `0` (valid result) |
| Binary file | Process normally (tokens are tokens) |
| Stdin + file args | Process both (stdin treated as unnamed input) |
| No args, no stdin | Show help, exit 0 |

## Dependencies

**Runtime (1 dependency):**
- [`gpt-tokenizer`](https://www.npmjs.com/package/gpt-tokenizer) — Fastest pure-JS tokenizer, supports all OpenAI models

**Dev:**
- `typescript`
- `@types/node`
- `esbuild` — Fast bundler, outputs single JS file
- `tsx` — Runs TypeScript directly for tests

## package.json

```json
{
  "name": "toks",
  "version": "0.1.0",
  "description": "Count tokens in files, like wc for LLMs",
  "type": "module",
  "main": "dist/cli.js",
  "bin": {
    "toks": "dist/cli.js"
  },
  "files": [
    "dist"
  ],
  "scripts": {
    "build": "esbuild src/cli.ts --bundle --platform=node --format=esm --banner:js='#!/usr/bin/env node' --outfile=dist/cli.js",
    "test": "npm run build && tsx --test tests/*.test.ts",
    "prepublishOnly": "npm test"
  },
  "engines": {
    "node": ">=22.0.0"
  },
  "keywords": ["tokens", "tokenizer", "llm", "openai", "gpt", "cli"],
  "license": "MIT",
  "dependencies": {
    "gpt-tokenizer": "^2.9.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "esbuild": "^0.20.0",
    "tsx": "^4.0.0"
  }
}
```

## Project Structure

```
toks/
├── .github/
│   └── workflows/
│       └── ci.yml      # GitHub Actions CI
├── src/
│   ├── cli.ts          # Entry point, arg parsing
│   ├── tokenizer.ts    # Tokenizer wrapper
│   └── files.ts        # File reading, line range parsing
├── tests/
│   ├── fixtures/       # Test fixtures
│   ├── parse.test.ts   # Unit tests for argument/range parsing
│   ├── tokenizer.test.ts # Unit tests for tokenizer wrapper
│   └── cli.test.ts     # Integration tests for CLI
├── dist/               # Built output (git-ignored)
│   └── cli.js          # Single bundled file with shebang
├── package.json
├── tsconfig.json
├── LICENSE
├── DESIGN.md
└── README.md
```

## Build & Distribution

### Development

```bash
npm install
npm run build    # bundles src/cli.ts → dist/cli.js with shebang
node dist/cli.js file.txt
```

The build script uses esbuild with `--banner:js='#!/usr/bin/env node'` to inject the shebang, making `dist/cli.js` directly executable.

### Install Globally (local dev)

```bash
npm link
toks file.txt
```

### Publish to npm

```bash
npm publish
```

### User Installation

```bash
npm install -g toks
toks file.txt
```

## Implementation Notes

### Argument Parsing

Use Node.js built-in `parseArgs`:

```typescript
import { parseArgs } from 'node:util'
```

### Line Range Parsing

Line numbers are **1-based** (like `sed`, `head`, `tail`).

Parse from the **last colon** only if what follows looks like a valid range. This handles filenames with colons (e.g., `foo:bar.txt` is treated as a filename, not a range).

```typescript
function parseFileArg(arg: string): { file: string; start?: number; end?: number } {
  // Try to match range pattern at the end: `:N`, `:N-M`, `:N-`, `:-M`
  const match = arg.match(/^(.+):(\d+)?(-)?(\d+)?$/)

  if (match) {
    const [, file, startStr, dash, endStr] = match
    // Only treat as range if we have at least one number or a dash
    if (startStr || dash || endStr) {
      let start = startStr ? parseInt(startStr, 10) : undefined
      let end = endStr ? parseInt(endStr, 10) : undefined

      // Line 0 is invalid (1-based), treat as filename
      if (start === 0 || end === 0) {
        return { file: arg }
      }

      if (dash) {
        // :N-M, :N-, :-M
        start = start ?? 1
        // Normalize inverted ranges
        if (end !== undefined && start > end) {
          [start, end] = [end, start]
        }
        return { file, start, end }
      } else if (start) {
        // :N (single line)
        return { file, start, end: start }
      }
    }
  }

  // No valid range, treat entire arg as filename
  return { file: arg }
}

// Examples:
// file.txt        → { file: "file.txt" }
// file.txt:50     → { file: "file.txt", start: 50, end: 50 }
// file.txt:1-100  → { file: "file.txt", start: 1, end: 100 }
// file.txt:50-    → { file: "file.txt", start: 50, end: undefined }
// file.txt:-50    → { file: "file.txt", start: 1, end: 50 }
// file.txt:10-5   → { file: "file.txt", start: 5, end: 10 } (normalized)
// file.txt:0      → { file: "file.txt:0" } (line 0 invalid)
// foo:bar.txt     → { file: "foo:bar.txt" } (no valid range after colon)
```

### Stdin Detection

```typescript
const hasStdin = !process.stdin.isTTY
```

### Version

Read version from package.json at build time. esbuild can inject it via `--define`:

```bash
esbuild ... --define:VERSION='"0.1.0"'
```

Or use a simple import (works with `--bundle`):

```typescript
import pkg from '../package.json' with { type: 'json' }
console.log(pkg.version)
```

## Testing

Uses Node.js built-in test runner with `tsx` to run TypeScript tests directly (no separate compilation step for tests).

### Run Tests

```bash
npm test
```

### Unit Tests

**`tests/parse.test.ts`** — Argument and range parsing:
- `file.txt` → no range
- `file.txt:50` → single line
- `file.txt:1-100` → range
- `file.txt:50-` → to end
- `file.txt:-50` → from start
- `foo:bar.txt` → colon in filename (no range)
- Edge cases: `:`, `::`, empty string

**`tests/tokenizer.test.ts`** — Tokenizer wrapper:
- Known string → expected token count
- Empty string → 0 tokens
- Different encodings produce different counts

### Integration Tests

**`tests/cli.test.ts`** — End-to-end CLI:
- Single file output format
- Multiple files with total
- Stdin input
- `--encoding` flag
- `--help` and `--version` flags
- Error cases (file not found, invalid encoding)

### Test Fixtures

```
tests/
└── fixtures/
    ├── hello.txt       # "Hello, world!" (known token count)
    ├── empty.txt       # Empty file
    └── multiline.txt   # Multiple lines for range testing
```

### Example Tests

**Unit test** (imports directly from src/):
```typescript
import { test } from 'node:test'
import assert from 'node:assert'
import { parseFileArg } from '../src/files.ts'

test('parses file with range', () => {
  const result = parseFileArg('file.txt:1-100')
  assert.deepStrictEqual(result, { file: 'file.txt', start: 1, end: 100 })
})
```

**Integration test** (runs CLI via execSync):
```typescript
import { test } from 'node:test'
import assert from 'node:assert'
import { execSync } from 'node:child_process'

test('counts tokens in file', () => {
  const output = execSync('node dist/cli.js tests/fixtures/hello.txt', { encoding: 'utf8' })
  assert.match(output, /^\s+\d+\s+tests\/fixtures\/hello\.txt\n$/)
})

test('exits 1 for missing file', () => {
  assert.throws(
    () => execSync('node dist/cli.js nonexistent.txt', { encoding: 'utf8' }),
    /No such file or directory/
  )
})
```

## References

- [gpt-tokenizer npm](https://www.npmjs.com/package/gpt-tokenizer)
- [esbuild](https://esbuild.github.io/)
- [Node.js parseArgs](https://nodejs.org/api/util.html#utilparseargsconfig)
