const API_ROOT = 'https://api.github.com'

export class GitHubError extends Error {
  constructor(message, status, rateLimited = false) {
    super(message)
    this.name = 'GitHubError'
    this.status = status
    this.rateLimited = rateLimited
  }
}

export function parseRepoInput(input) {
  const value = input.trim()
  let owner
  let repo

  if (/^[\w.-]+\/[\w.-]+$/.test(value)) {
    ;[owner, repo] = value.split('/')
  } else {
    let url
    try {
      url = new URL(value)
    } catch {
      throw new Error('Enter a repository as owner/repo or a github.com URL.')
    }

    if (!['github.com', 'www.github.com'].includes(url.hostname.toLowerCase())) {
      throw new Error('Please use a public repository hosted on github.com.')
    }

    const segments = url.pathname.split('/').filter(Boolean)
    if (segments.length < 2) {
      throw new Error('That URL does not include both an owner and repository.')
    }
    ;[owner, repo] = segments
  }

  repo = repo.replace(/\.git$/i, '')
  if (!owner || !repo) {
    throw new Error('Enter a repository as owner/repo or a github.com URL.')
  }
  return { owner, repo }
}

export async function githubRequest(path, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_ROOT}${path}`, { headers })
  } catch {
    throw new Error('Network request failed. Check your connection and try again.')
  }

  if (!response.ok) {
    const errorBody = await response.text()
    let apiMessage = ''
    try {
      apiMessage = JSON.parse(errorBody).message || ''
    } catch {
      apiMessage = errorBody
    }
    const rateLimited = response.status === 429 || (response.status === 403 &&
      (response.headers.get('x-ratelimit-remaining') === '0' ||
        response.headers.has('retry-after') ||
        /rate limit/i.test(apiMessage)))
    let message = `GitHub returned an error (${response.status}).`
    if (response.status === 404) message = 'Repository or requested file was not found.'
    if (response.status === 401) message = 'The GitHub token is invalid or expired. Remove it or enter a valid token.'
    if (rateLimited) message = 'GitHub API rate limit reached. Try again later or add a token.'
    if (response.status === 403 && !rateLimited) message = 'GitHub denied this request. The repository may be unavailable.'
    throw new GitHubError(message, response.status, rateLimited)
  }

  return response.json()
}

export function rawFileUrl(owner, repo, branch, path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodedPath}`
}

export async function fetchRawText(url) {
  let response
  try {
    response = await fetch(url)
  } catch {
    throw new Error('Could not fetch a repository file. Check your connection and try again.')
  }
  if (!response.ok) throw new GitHubError(`Could not fetch a repository file (${response.status}).`, response.status)
  return response.text()
}

export function decodeGitHubContent(content) {
  const binary = atob(content.replace(/\s/g, ''))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
