import { fetchRawText, githubRequest, rawFileUrl } from '../lib/github.js'

const TEXT_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.py', '.go', '.java', '.rb', '.php', '.cs',
  '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.sh', '.xml',
  '.gradle', '.properties', '.sql',
])
const SECRET_PATTERNS = [
  { type: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { type: 'AWS secret key', regex: /(?:aws_secret_access_key|aws_secret_key)\s*[:=]\s*["']?([A-Za-z0-9/+=]{30,})/gi, capture: 1 },
  { type: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g },
  { type: 'Credential assignment', regex: /\b(api[_-]?key|secret|token|password)\b\s*[:=]\s*(?:"([^"\r\n]{12,})"|'([^'\r\n]{12,})'|([A-Za-z0-9_./+=-]{12,}))/gi, selectValue: true },
  { type: 'Private key', regex: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/g },
]

function isEnvironmentReference(value) {
  const reference = value.trim()
  return /^(?:(?:process|import\.meta|Deno|Bun)\.env(?:\.[A-Za-z_$][\w$]*|\[['"][A-Za-z_$][\w$]*['"]\])?|(?:env|environment)\.[A-Za-z_$][\w$]*|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)$/.test(reference)
}

export function maskSecret(value) {
  return `${value.slice(0, 4)}***`
}

export function scanText(text) {
  const findings = []
  for (const pattern of SECRET_PATTERNS) {
    for (const match of text.matchAll(pattern.regex)) {
      const value = pattern.capture ? match[pattern.capture] : pattern.selectValue ? match.slice(2).find(Boolean) : match[0]
      if (pattern.selectValue && isEnvironmentReference(value)) continue
      findings.push({ type: pattern.type, masked: maskSecret(value) })
    }
  }
  return findings
}

function isSensitivePath(path) {
  const name = path.split('/').pop().toLowerCase()
  const envFile = name === '.env' || (name.startsWith('.env.') && !/\.(?:example|sample|template)$/.test(name))
  return envFile || name.endsWith('.pem') || name === 'id_rsa' ||
    name === 'credentials' || name.startsWith('credentials.') || path.toLowerCase().split('/').includes('.aws')
}

function hasEnvIgnoreRule(text) {
  return text.split(/\r?\n/).some((line) => {
    const rule = line.trim()
    return rule === '.env' || rule === '.env.*' || rule === '/.env' || rule === '/.env.*'
  })
}

function isTextCandidate(path) {
  const dot = path.lastIndexOf('.')
  return dot >= 0 && TEXT_EXTENSIONS.has(path.slice(dot).toLowerCase())
}

export async function checkSecrets({ owner, repo, token, repository, getTree }) {
  const tree = getTree
    ? await getTree()
    : await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/HEAD?recursive=1`, token)
  const entries = tree.tree || []
  const flaggedPaths = entries.filter((entry) => entry.type === 'blob' && isSensitivePath(entry.path)).map((entry) => entry.path)
  const gitignore = entries.find((entry) => entry.type === 'blob' && entry.path === '.gitignore')
  let ignoresEnv = false
  if (gitignore && gitignore.size < 100_000) {
    const text = await fetchRawText(rawFileUrl(owner, repo, repository.default_branch, '.gitignore'))
    ignoresEnv = hasEnvIgnoreRule(text)
  }

  const candidates = entries
    .filter((entry) => entry.type === 'blob' && entry.size < 100_000 && isTextCandidate(entry.path) && !isSensitivePath(entry.path))
    .slice(0, 40)
  const fileFindings = []
  const scanned = await Promise.all(candidates.map(async (entry) => {
    const text = await fetchRawText(rawFileUrl(owner, repo, repository.default_branch, entry.path))
    return { path: entry.path, findings: scanText(text) }
  }))
  for (const item of scanned) {
    for (const finding of item.findings) fileFindings.push({ ...finding, path: item.path })
  }

  const clean = fileFindings.length === 0 && flaggedPaths.length === 0
  const points = clean ? 15 + (ignoresEnv ? 5 : 0) : (ignoresEnv ? 5 : 0)
  const truncatedNote = tree.truncated ? ' GitHub returned a truncated file tree, so this scan may be incomplete.' : ''
  const fixes = []
  if (!clean) fixes.push('Remove committed credential-like values, rotate any confirmed exposed keys, and remove sensitive files.')
  if (!ignoresEnv) fixes.push('Add .env to .gitignore to earn +5 pts.')
  return {
    id: 'secrets',
    title: 'Secret safety',
    points,
    max: 20,
    status: clean ? (tree.truncated ? 'warn' : 'pass') : 'fail',
    message: clean
      ? `${ignoresEnv ? '.env is ignored' : '.env is not explicitly ignored'}; no supported hard-coded credential patterns found in ${candidates.length} scanned files.${truncatedNote}`
      : `${flaggedPaths.length} sensitive filename(s) and ${fileFindings.length} potential hard-coded credential pattern(s) found. ${fileFindings.slice(0, 3).map((item) => `${item.type} (${item.masked}) in ${item.path}`).join('; ')}${truncatedNote}`,
    fix: fixes.join(' '),
  }
}
