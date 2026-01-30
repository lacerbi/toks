import { countTokens as countO200k } from 'gpt-tokenizer/encoding/o200k_base'
import { countTokens as countCl100k } from 'gpt-tokenizer/encoding/cl100k_base'
import { countTokens as countP50k } from 'gpt-tokenizer/encoding/p50k_base'
import { countTokens as countR50k } from 'gpt-tokenizer/encoding/r50k_base'

const ENCODERS: Record<string, (text: string) => number> = {
  'o200k_base': countO200k,
  'cl100k_base': countCl100k,
  'p50k_base': countP50k,
  'r50k_base': countR50k,
}

export const SUPPORTED_ENCODINGS = Object.keys(ENCODERS)
export const DEFAULT_ENCODING = 'o200k_base'

export function countTokens(text: string, encoding = DEFAULT_ENCODING): number {
  const encoder = ENCODERS[encoding]
  if (!encoder) {
    throw new Error(`Invalid encoding: ${encoding}`)
  }
  return encoder(text)
}

export function isValidEncoding(name: string): boolean {
  return name in ENCODERS
}
