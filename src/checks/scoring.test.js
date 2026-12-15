import { describe, expect, it } from 'vitest'
import { scoreLicense } from './license.js'
import { scoreReadme } from './readme.js'
import { maskSecret, scanText } from './secrets.js'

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
    const findings = scanText('api_key="supersecretvalue123" password = myLongSecretValue_123')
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

  it('masks short and long values consistently', () => {
    expect(maskSecret('abc')).toBe('abc***')
    expect(maskSecret('abcdefgh')).toBe('abcd***')
  })
})
