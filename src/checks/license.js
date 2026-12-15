export const APPROVED_LICENSES = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'GPL-2.0',
  'GPL-3.0',
  'AGPL-3.0',
])

export function scoreLicense(spdxId) {
  return APPROVED_LICENSES.has(spdxId) ? 20 : 0
}

export async function checkLicense({ repository }) {
  const spdx = repository.license?.spdx_id
  const points = scoreLicense(spdx)
  const pass = points > 0
  return {
    id: 'license',
    title: 'Open-source license',
    points,
    max: 20,
    status: pass ? 'pass' : 'fail',
    message: pass
      ? `Approved ${spdx} license detected.`
      : repository.license ? 'License is not on the approved list.' : 'No recognized license file was found.',
    fix: pass ? '' : 'Add a LICENSE file (MIT recommended): +20 pts — https://choosealicense.com',
  }
}
