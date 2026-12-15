import { githubRequest } from '../lib/github.js'

export async function checkTeam({ owner, repo, token }) {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  const [contributors, commits] = await Promise.all([
    githubRequest(`${base}/contributors?per_page=100`, token),
    githubRequest(`${base}/commits?per_page=100`, token),
  ])
  const list = Array.isArray(contributors) ? contributors : []
  const commitList = Array.isArray(commits) ? commits : []
  const total = list.reduce((sum, contributor) => sum + (contributor.contributions || 0), 0)
  const largestShare = total ? Math.max(...list.map((contributor) => contributor.contributions || 0)) / total : 1
  const multiple = list.length >= 2
  const balanced = multiple && largestShare <= 0.9
  const enoughCommits = commitList.length >= 10
  const points = (multiple ? 6 : 0) + (balanced ? 5 : 0) + (enoughCommits ? 4 : 0)
  const pass = points >= 10
  return {
    id: 'team',
    title: 'Team collaboration',
    points,
    max: 15,
    status: pass ? 'pass' : points > 0 ? 'warn' : 'fail',
    message: `${list.length} contributor(s), ${commitList.length}${commitList.length === 100 ? '+' : ''} recent commits${multiple ? `, largest contributor has ${Math.round(largestShare * 100)}%` : ''}.`,
    fix: pass ? '' : 'Invite a teammate to contribute, share work across contributors, and make at least 10 meaningful commits.',
  }
}
