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

## Dependencies

**Runtime (1 dependency):**
- [`gpt-tokenizer`](https://www.npmjs.com/package/gpt-tokenizer) — Fastest pure-JS tokenizer, supports all OpenAI models

**Dev:**
- `typescript`
- `@types/node`
- `esbuild` — Fast bundler, outputs single JS file

## Project Structure

```
toks/
├── src/
│   ├── cli.ts          # Entry point, arg parsing
│   ├── tokenizer.ts    # Tokenizer wrapper
│   └── files.ts        # File reading, line range parsing
├── dist/               # Built output (git-ignored)
│   └── cli.js          # Single bundled file with shebang
├── package.json
├── tsconfig.json
├── PROJECT.md
└── README.md
```

## Build & Distribution

### Development

```bash
npm install
npm run build
node dist/cli.js file.txt
```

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

Use Node.js built-in `parseArgs` (available since Node 18.3 / Bun 1.0):

```typescript
import { parseArgs } from 'node:util'
```

### Line Range Parsing

Regex pattern for `filename:start-end`:

```typescript
const RANGE_PATTERN = /^(.+?)(?::(\d+)?(-)?(\d+)?)?$/
// file.txt        → file.txt, all lines
// file.txt:50     → file.txt, line 50
// file.txt:1-100  → file.txt, lines 1-100
// file.txt:50-    → file.txt, line 50 to end
// file.txt:-50    → file.txt, first 50 lines
```

### Stdin Detection

```typescript
const hasStdin = !process.stdin.isTTY
```

## References

- [gpt-tokenizer npm](https://www.npmjs.com/package/gpt-tokenizer)
- [esbuild](https://esbuild.github.io/)
- [Node.js parseArgs](https://nodejs.org/api/util.html#utilparseargsconfig)
