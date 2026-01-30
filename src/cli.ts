import { parseArgs } from 'node:util'
import { parseFileArg, readFileContent, readStdin } from './files.js'
import { countTokens, isValidEncoding, SUPPORTED_ENCODINGS, DEFAULT_ENCODING } from './tokenizer.js'
import pkg from '../package.json' with { type: 'json' }

const HELP = `Usage: toks [options] [file...]

Count tokens in files, like wc for LLMs.

Options:
  -e, --encoding <name>  Tokenizer encoding (default: ${DEFAULT_ENCODING})
  -h, --help             Show help
  -v, --version          Show version

Supported encodings:
  ${SUPPORTED_ENCODINGS.join(', ')}

Examples:
  toks file.txt              Count tokens in file
  toks file.txt:1-100        Count tokens in lines 1-100
  echo "hello" | toks        Count tokens from stdin
`

interface Result {
  name?: string
  tokens: number
}

function formatOutput(results: Result[]): string {
  if (results.length === 0) return ''

  // Find max token count width for alignment
  const maxTokens = Math.max(...results.map(r => r.tokens))
  const width = Math.max(String(maxTokens).length, 4)

  const lines: string[] = []

  for (const result of results) {
    const count = String(result.tokens).padStart(width + 4)
    if (result.name) {
      lines.push(`${count}  ${result.name}`)
    } else {
      lines.push(count)
    }
  }

  // Add total if multiple results
  if (results.length > 1) {
    const total = results.reduce((sum, r) => sum + r.tokens, 0)
    const count = String(total).padStart(width + 4)
    lines.push(`${count}  total`)
  }

  return lines.join('\n') + '\n'
}

async function main(): Promise<number> {
  let args: ReturnType<typeof parseArgs>

  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        encoding: { type: 'string', short: 'e', default: DEFAULT_ENCODING },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    process.stderr.write(`toks: ${message}\n`)
    return 1
  }

  const { values, positionals } = args

  if (values.help) {
    process.stdout.write(HELP)
    return 0
  }

  if (values.version) {
    process.stdout.write(`${pkg.version}\n`)
    return 0
  }

  const encoding = values.encoding as string
  if (!isValidEncoding(encoding)) {
    process.stderr.write(`toks: invalid encoding '${encoding}'\n`)
    process.stderr.write(`Valid encodings: ${SUPPORTED_ENCODINGS.join(', ')}\n`)
    return 1
  }

  const hasStdin = !process.stdin.isTTY
  const hasFiles = positionals.length > 0

  // No input: show help
  if (!hasStdin && !hasFiles) {
    process.stdout.write(HELP)
    return 0
  }

  const results: Result[] = []

  // Process stdin if available
  if (hasStdin) {
    const content = await readStdin()
    // Only count stdin if there's actual content (avoids false positives in subprocess env)
    if (content.length > 0) {
      const tokens = countTokens(content, encoding)
      results.push({ tokens })
    }
  }

  // Process file arguments
  for (const arg of positionals) {
    const parsed = parseFileArg(arg)

    try {
      const content = readFileContent(parsed.file, parsed.start, parsed.end)
      const tokens = countTokens(content, encoding)
      results.push({ name: arg, tokens })
    } catch (err) {
      if (err instanceof Error) {
        const code = (err as NodeJS.ErrnoException).code
        if (code === 'ENOENT') {
          process.stderr.write(`toks: ${parsed.file}: No such file or directory\n`)
        } else if (code === 'EACCES') {
          process.stderr.write(`toks: ${parsed.file}: Permission denied\n`)
        } else {
          process.stderr.write(`toks: ${parsed.file}: ${err.message}\n`)
        }
      }
      return 1
    }
  }

  // If no results (e.g., stdin was detected but empty, no files), show help
  if (results.length === 0) {
    process.stdout.write(HELP)
    return 0
  }

  process.stdout.write(formatOutput(results))
  return 0
}

main().then(code => process.exit(code))
