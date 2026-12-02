// Seeds Firestore (project biz-roots) with the admin list + starter resources.
// Uses the Firestore REST API with your gcloud login (bypasses security rules,
// so it needs an account with access to the project). Safe to re-run: fixed
// document IDs overwrite instead of duplicating.
//
//   node scripts/seed.mjs                      # uses active gcloud account
//   node scripts/seed.mjs you@gmail.com        # uses a specific gcloud account

import { execSync } from 'node:child_process'

const PROJECT = 'biz-roots'
const ADMINS = ['desrosiersjoshua5@gmail.com', 'codexandars@gmail.com']

// Researched Dec 2026. Dates are deadlines or event start dates; confirm on each site.
const RESOURCES = {
  'rice-business-plan-competition': {
    title: 'Rice Business Plan Competition 2027',
    url: 'https://rbpc.rice.edu',
    type: 'competition',
    date: '2027-01-29',
    location: 'Houston, TX',
    description:
      'One of the largest student startup competitions in the world. Applications close Jan 29, 2027; finals in Houston in April 2027.',
    tags: ['students', 'pitch', 'texas', 'cash-prizes'],
  },
  'penn-venture-lab-startup-challenge': {
    title: 'Penn Venture Lab Startup Challenge',
    url: 'https://venturelab.upenn.edu/startup-challenge',
    type: 'competition',
    date: '2027-01-10',
    location: 'Philadelphia, PA',
    description:
      'Startup challenge for Penn student founders. Applications due Jan 10, 2027, virtual semifinal in March, in-person finals May 6, 2027.',
    tags: ['students', 'pitch', 'university'],
  },
  'blue-ocean-student-entrepreneur-competition': {
    title: 'Blue Ocean Student Entrepreneur Competition',
    url: 'https://blueoceancompetition.org/',
    type: 'competition',
    date: '2027-02-21',
    location: 'Online',
    description:
      'Free global pitch competition for high school students (ages 14 to 18). Pitch deadline Feb 21, 2027; winners announced in May.',
    tags: ['high-school', 'pitch', 'online', 'free'],
  },
  'sxsw-pitch-2027': {
    title: 'SXSW Pitch 2027',
    url: 'https://sxsw.com/pitch/',
    type: 'event',
    date: '2027-03-16',
    location: 'Austin, TX',
    description:
      'Early-stage startups pitch live to judges, investors, and press at SXSW, March 16 to 17, 2027. Includes a student category.',
    tags: ['pitch', 'investors', 'texas', 'students'],
  },
  'startup-grind-global-2027': {
    title: 'Startup Grind Global Conference',
    url: 'https://www.startupgrind.com',
    type: 'event',
    date: '2027-04-27',
    location: 'Redwood City, CA',
    description:
      "Startup Grind's global conference in late April 2027, with founder talks, investor meetings, and a pitch competition for early-stage startups.",
    tags: ['networking', 'conference', 'pitch', 'investors'],
  },
  'pitch-black-2027': {
    title: 'Pitch Black Conference',
    url: 'https://wepitchblack.com/',
    type: 'event',
    date: '2027-06-12',
    location: 'Midwest',
    description:
      'Pitch competition and conference for founders based in Nebraska, Iowa, Missouri, Minnesota, or Kansas. Finalists pitch live June 12, 2027.',
    tags: ['midwest', 'pitch', 'networking'],
  },
  'y-combinator': {
    title: 'Y Combinator',
    url: 'https://www.ycombinator.com/apply',
    type: 'accelerator',
    date: '',
    location: 'San Francisco, CA',
    description:
      'Three-month accelerator that invests in very early startups. The Spring 2027 deadline is not confirmed yet; Early Decision applications are open.',
    tags: ['accelerator', 'investors', 'early-stage'],
  },
  'venturewell-e-team-grants': {
    title: 'VentureWell E-Team Grants',
    url: 'https://venturewell.org',
    type: 'grant',
    date: '',
    location: 'US',
    description:
      'Non-dilutive grants and training for student teams turning science and engineering inventions into ventures with social or environmental impact.',
    tags: ['students', 'grants', 'stem', 'no-equity'],
  },
  'sba-microloans': {
    title: 'SBA Microloans',
    url: 'https://www.sba.gov/funding-programs/loans/microloans',
    type: 'loan',
    date: '',
    location: 'US',
    description:
      'Small loans of up to $50,000 through nonprofit lenders to start or grow a small business. Lenders often include business training.',
    tags: ['loans', 'small-business', 'us'],
  },
  sbir: {
    title: 'SBIR / STTR (America’s Seed Fund)',
    url: 'https://www.sbir.gov',
    type: 'grant',
    date: '',
    location: 'US',
    description:
      'Federal programs that fund small businesses doing research and development with commercial potential, without taking equity.',
    tags: ['federal', 'grants', 'r-and-d', 'no-equity'],
  },
  'score-mentoring': {
    title: 'SCORE Mentoring',
    url: 'https://www.score.org',
    type: 'mentorship',
    date: '',
    location: 'US / Online',
    description:
      'Free one-on-one mentoring from experienced business volunteers, plus free workshops and templates.',
    tags: ['mentorship', 'free', 'networking'],
  },
}

// ---- REST helpers -----------------------------------------------------------
const account = process.argv[2] || ''
const token = execSync(`gcloud auth print-access-token ${account}`, { encoding: 'utf8' }).trim()
const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`

const toValue = (v) => {
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  return { stringValue: String(v) }
}
const toFields = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)]))

async function put(path, data) {
  const res = await fetch(`${base}/${path}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFields(data) }),
  })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
  console.log('✓', path)
}

await put('data/admins', { emails: ADMINS })

// Stagger createdAt so the feed keeps this order (newest first = list order)
const now = Date.now()
const entries = Object.entries(RESOURCES)
for (const [i, [id, r]] of entries.entries()) {
  await put(`resources/${id}`, {
    ...r,
    createdBy: 'seed',
    createdByName: 'BizRoots',
    createdAt: new Date(now - i * 1000),
  })
}
console.log(`Seeded ${entries.length} resources + admins (${ADMINS.join(', ')})`)
