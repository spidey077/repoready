import { describe, expect, it, vi } from 'vitest'
import { scoreLicense } from './license.js'
import { scoreReadme } from './readme.js'
import { scanText } from './secrets.js'
import { githubRequest } from '../lib/github.js'

describe('rubric scoring helpers', () => {
  it('awards license points only to an approved SPDX identifier', () => {
    expect(scoreLicense('MIT')).toBe(20)
    expect(scoreLicense('NOASSERTION')).toBe(0)
    expect(scoreLicense(null)).toBe(0)
  })

  it('awards README sections, length and media points without exceeding 25', () => {
    const complete = `# Project\n${[
      'Problem', 'Solution', 'Tech Stack', 'Installation', 'Demo', 'Team', 'Acknowledgements', 'License',
    ].map((heading) => `## ${heading}\n${'Useful details '.repeat(40)}`).join('\n')}\n![Preview](https://example.com/demo.png)`
    const result = scoreReadme(complete)
    expect(result.foundSections).toBe(8)
    expect(result.points).toBe(25)
    expect(scoreReadme('# Tiny').points).toBe(0)
  })

  it('detects credential patterns and exposes only masked values', () => {
    const findings = scanText('api_key="supersecretvalue123" password = myLongSecretValue_123 const apiKey = process.env.GEMINI_API_KEY; const apiKey = GEMINI_API_KEY')
    expect(findings).toHaveLength(2)
    expect(findings[0].masked).toBe('supe***')
    expect(findings[1].masked).toBe('myLo***')
    expect(JSON.stringify(findings)).not.toContain('supersecretvalue123')
    expect(JSON.stringify(findings)).not.toContain('myLongSecretValue_123')
  })

  it('detects AWS, GitHub tokens and private key headers', () => {
    const findings = scanText(['AKIA', '1234567890ABCDEF'].join('') + ' ghp_123456789012345678901234 -----BEGIN PRIVATE KEY-----')
    expect(findings.map((item) => item.type)).toEqual(['AWS access key', 'GitHub token', 'Private key'])
  })

  it('explains when a GitHub token is invalid or expired', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Bad credentials' }),
      { status: 401, headers: { 'content-type': 'application/json' } },
    ))
    try {
      await expect(githubRequest('/user', 'expired-test-token')).rejects.toThrow(
        'The GitHub token is invalid or expired. Remove it or enter a valid token.',
      )
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
