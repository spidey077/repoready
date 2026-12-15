import { githubRequest } from '../lib/github.js'

const SOURCE_EXTENSIONS = /\.(?:js|jsx|ts|tsx|py|go|java|rb|php|cs|rs|swift|kt|html|css)$/i
const MANIFESTS = new Set([
  'package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod',
  'pom.xml', 'build.gradle', 'composer.json', 'Gemfile', 'mix.exs',
])

export async function checkFunctionality({ owner, repo, token, repository, getTree }) {
  const [treeResult, aheadResult] = await Promise.all([
    getTree
      ? getTree()
      : githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/HEAD?recursive=1`, token),
    repository.fork && repository.parent
      ? githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/compare/${encodeURIComponent(repository.parent.full_name)}:${encodeURIComponent(repository.parent.default_branch)}...${encodeURIComponent(owner)}:${encodeURIComponent(repository.default_branch)}`, token).catch(() => null)
      : Promise.resolve(null),
  ])
  const paths = (treeResult.tree || []).filter((entry) => entry.type === 'blob').map((entry) => entry.path)
  const hasSource = paths.some((path) => SOURCE_EXTENSIONS.test(path) && !/(?:^|\/)(?:README|LICENSE)(?:\.|$)/i.test(path))
  const hasManifest = paths.some((path) => MANIFESTS.has(path.split('/').pop()))
  const forkStatus = !repository.fork ? true : aheadResult ? aheadResult.ahead_by > 0 : null
  const points = (hasSource ? 4 : 0) + (hasManifest ? 3 : 0) + (forkStatus === true ? 3 : 0)
  const pass = points === 10
  const messages = [
    hasSource ? 'source files present' : 'no clear source files found',
    hasManifest ? 'project manifest present' : 'no recognized package manifest found',
    forkStatus === true ? 'project appears independently developed' : forkStatus === false ? 'fork has no changes ahead of its parent' : 'fork changes could not be verified',
  ]
  return {
    id: 'functionality',
    title: 'Meaningful functionality',
    points,
    max: 10,
    status: pass ? 'pass' : points > 0 ? 'warn' : 'fail',
    message: messages.join('; ') + '.',
    fix: pass ? '' : 'Add working source code and a package manifest; if this is a fork, make meaningful changes beyond the parent.',
  }
}
