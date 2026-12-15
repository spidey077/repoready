export async function checkPublic({ repository }) {
  const isPublic = !repository.private
  return {
    id: 'public',
    title: 'Public repository',
    points: isPublic ? 10 : 0,
    max: 10,
    status: isPublic ? 'pass' : 'fail',
    message: isPublic ? 'Repository is public and accessible.' : 'Repository is private.',
    fix: isPublic ? '' : 'Make the repository public so judges can access it: +10 pts.',
  }
}
