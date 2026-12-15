import { fetchRawText, githubRequest, rawFileUrl } from '../lib/github.js'

const SECTION_GROUPS = [
  /problem|motivation|why/i,
  /solution|features|what it does/i,
  /tech stack|technology|built with/i,
  /setup|installation|usage|getting started/i,
  /demo|screenshots|preview/i,
  /team|contributors|authors/i,
  /acknowledg(e)?ments|credits|thanks/i,
  /\blicen[cs]e\b/i,
]

export function scoreReadme(text) {
  const headings = [...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) => match[1])
  const foundSections = SECTION_GROUPS.filter((pattern) => headings.some((heading) => pattern.test(heading))).length
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const hasMedia = /!\[[^\]]*]\([^)]+\)|https?:\/\/\S+\.(?:png|jpe?g|gif|webp|mp4|mov)(?:\?\S*)?/i.test(text)
  const sectionPoints = Math.round(foundSections * 2)
  const lengthPoints = words > 300 ? 5 : Math.min(5, Math.floor(words / 60))
  const mediaPoints = hasMedia ? 4 : 0
  return {
    points: Math.min(25, sectionPoints + lengthPoints + mediaPoints),
    foundSections,
    words,
    hasMedia,
  }
}

export async function checkReadme({ owner, repo, token, repository, getTree }) {
  const tree = getTree
    ? await getTree()
    : await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/HEAD?recursive=1`, token)
  const readme = (tree.tree || [])
    .filter((entry) => entry.type === 'blob' && !entry.path.includes('/') && /^readme(?:\.[^/]+)?$/i.test(entry.path))
    .sort((a, b) => a.path.toLowerCase().localeCompare(b.path.toLowerCase()))[0]
  if (!readme) {
    return {
      id: 'readme', title: 'README quality', points: 0, max: 25, status: 'fail',
      message: 'No README file was found.',
      fix: 'Add a README with the problem, solution, tech stack, setup, demo, team, credits, and license; aim for 300+ words.',
    }
  }
  const text = await fetchRawText(rawFileUrl(owner, repo, repository.default_branch, readme.path))
  const score = scoreReadme(text)
  const pass = score.points >= 18
  const fix = score.points === 25
    ? ''
    : 'Add clear README sections for the problem, solution, tech stack, setup, demo, team, credits, and license; include screenshots and 300+ words.'
  return {
    id: 'readme',
    title: 'README quality',
    points: score.points,
    max: 25,
    status: pass ? 'pass' : score.points > 0 ? 'warn' : 'fail',
    message: `${score.foundSections}/8 recommended sections, ${score.words} words${score.hasMedia ? ', media included' : ''}.`,
    fix,
  }
}
