import { readFileSync } from 'node:fs'

export interface FileArg {
  file: string
  start?: number
  end?: number
}

/**
 * Parse file argument with optional line range.
 * Line numbers are 1-based.
 */
export function parseFileArg(arg: string): FileArg {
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

/**
 * Read file content, optionally extracting a line range.
 * Line numbers are 1-based.
 */
export function readFileContent(file: string, start?: number, end?: number): string {
  const content = readFileSync(file, 'utf8')

  if (start === undefined && end === undefined) {
    return content
  }

  const lines = content.split('\n')
  const startIdx = (start ?? 1) - 1
  const endIdx = end ?? lines.length

  return lines.slice(startIdx, endIdx).join('\n')
}

/**
 * Read all content from stdin.
 */
export async function readStdin(): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}
