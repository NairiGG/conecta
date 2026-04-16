import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  initiateGoogleLogin,
  fetchUserEmail,
  fetchRecentEmails,
  fetchCalendarEvents,
  fetchGoogleContacts,
  signOut as googleSignOut,
} from './lib/google.js'

// ══════════════════════════════════════════════════════════════════════════════
// DATA
// ══════════════════════════════════════════════════════════════════════════════
const APP_TODAY = new Date('2026-04-15')

const RAW_CONTACTS = [
  {
    id: 1, name: 'Sarah Chen', role: 'VP of Product', company: 'Stripe',
    initials: 'SC', email: 'sarah.chen@stripe.com', phone: '+1 415-555-0101',
    school: 'Stanford GSB', industry: 'Fintech', vip: true,
    location: 'San Francisco, CA',
    lastContact: '2026-04-10',
    meetings: [
      { date: '2026-04-10', type: '1:1', topic: 'Product roadmap alignment', duration: 60 },
      { date: '2026-03-22', type: '1:1', topic: 'Career advice session', duration: 45 },
      { date: '2026-02-14', type: 'group', topic: 'Startup founder dinner', duration: 180 },
    ],
    interactions: [
      { date: '2026-04-12', type: 'email', note: 'Shared article on fintech trends' },
      { date: '2026-04-08', type: 'linkedin', note: 'Commented on her funding post' },
      { date: '2026-03-30', type: 'text', note: 'Quick check-in on Series A prep' },
      { date: '2026-03-22', type: 'meeting', note: '1:1 coffee in SoMa' },
      { date: '2026-03-10', type: 'email', note: 'Introduced to Marcus Webb at Sequoia' },
    ],
    sharedInterests: ['fintech', 'product strategy', 'meditation', 'trail running'],
    importantDates: { birthday: '1990-03-15', workAnniversary: '2022-01-15' },
    importance: 9,
    notes: 'Key ally for Series A. Knows everyone in Bay Area fintech. Introduced me to Marcus.',
    tags: ['fintech', 'mentor', 'connector'],
    connections: [2, 4, 6],
    upcomingMeeting: { date: '2026-04-22', topic: 'Series A strategy', type: '1:1' },
    drafts: [{ subject: 'Following up on deck feedback', preview: 'Hey Sarah, thanks again for the time last week…' }],
  },
  {
    id: 2, name: 'Marcus Webb', role: 'Partner', company: 'Sequoia Capital',
    initials: 'MW', email: 'mwebb@sequoia.com', phone: '+1 650-555-0202',
    school: 'Harvard Business School', industry: 'Venture Capital', vip: true,
    location: 'Menlo Park, CA',
    lastContact: '2026-04-01',
    meetings: [
      { date: '2026-04-01', type: '1:1', topic: 'Series A pitch discussion', duration: 90 },
      { date: '2026-02-20', type: '1:1', topic: 'Market sizing deep-dive', duration: 60 },
    ],
    interactions: [
      { date: '2026-04-05', type: 'email', note: 'Sent updated pitch deck' },
      { date: '2026-04-01', type: 'meeting', note: 'Coffee at Sequoia HQ' },
      { date: '2026-03-15', type: 'linkedin', note: 'Connected via Sarah Chen intro' },
    ],
    sharedInterests: ['B2B SaaS', 'enterprise software', 'tennis', 'wine tasting'],
    importantDates: { birthday: '1978-07-22' },
    importance: 10,
    notes: 'Lead partner on our term sheet. Most important relationship right now.',
    tags: ['investor', 'vip', 'series-a'],
    connections: [1, 3],
    upcomingMeeting: { date: '2026-04-18', topic: 'Term sheet review', type: '1:1' },
    drafts: [{ subject: 'Term sheet clarification', preview: 'Marcus, wanted to follow up on the liquidation preference clause…' }],
  },
  {
    id: 3, name: 'Priya Kapoor', role: 'Head of Partnerships', company: 'Salesforce',
    initials: 'PK', email: 'p.kapoor@salesforce.com', phone: '+1 212-555-0303',
    school: 'Wharton', industry: 'Enterprise SaaS', vip: false,
    location: 'New York, NY',
    lastContact: '2026-03-28',
    meetings: [
      { date: '2026-03-28', type: '1:1', topic: 'Partnership framework discussion', duration: 45 },
      { date: '2026-01-15', type: 'group', topic: 'SaaStr Annual conference', duration: 30 },
    ],
    interactions: [
      { date: '2026-04-02', type: 'email', note: 'Sent enterprise partnership proposal deck' },
      { date: '2026-03-28', type: 'meeting', note: 'Video call — very positive reaction' },
      { date: '2026-02-10', type: 'linkedin', note: 'Liked her post on CRM evolution' },
    ],
    sharedInterests: ['CRM', 'enterprise partnerships', 'yoga', 'travel hacking'],
    importantDates: { birthday: '1985-11-03', workAnniversary: '2020-06-01' },
    importance: 7,
    notes: 'Potential $2M partnership pipeline. Responded enthusiastically to proposal.',
    tags: ['partnership', 'enterprise', 'salesforce'],
    connections: [2, 5],
    upcomingMeeting: null,
    drafts: [],
  },
  {
    id: 4, name: 'James Okafor', role: 'CTO', company: 'TechNova',
    initials: 'JO', email: 'james@technova.io', phone: '+1 512-555-0404',
    school: 'MIT', industry: 'Deep Tech', vip: false,
    location: 'Austin, TX',
    lastContact: '2026-03-10',
    meetings: [
      { date: '2026-03-10', type: '1:1', topic: 'Technical architecture review', duration: 60 },
      { date: '2026-01-20', type: '1:1', topic: 'Engineering team scaling', duration: 75 },
      { date: '2025-11-05', type: '1:1', topic: 'Eng culture & processes', duration: 60 },
    ],
    interactions: [
      { date: '2026-03-12', type: 'text', note: 'Quick question on gRPC vs REST' },
      { date: '2026-03-10', type: 'meeting', note: 'Lunch at Uchi in Austin' },
      { date: '2026-02-28', type: 'email', note: 'Shared hiring resources and JD templates' },
    ],
    sharedInterests: ['distributed systems', 'AI/ML', 'distance running', 'chess'],
    importantDates: { birthday: '1987-05-18', workAnniversary: '2021-03-01' },
    importance: 8,
    notes: 'Potential technical advisor. Deep distributed systems expertise.',
    tags: ['advisor', 'technical', 'peer-cto'],
    connections: [1, 6, 7],
    upcomingMeeting: null,
    drafts: [],
  },
  {
    id: 5, name: 'Elena Vasquez', role: 'CMO', company: 'GrowthLabs',
    initials: 'EV', email: 'elena@growthlabs.co', phone: '+1 305-555-0505',
    school: 'Columbia Business School', industry: 'B2C SaaS', vip: false,
    location: 'Miami, FL',
    lastContact: '2026-02-20',
    meetings: [
      { date: '2026-02-20', type: '1:1', topic: 'GTM strategy for PLG motion', duration: 60 },
      { date: '2025-12-10', type: 'group', topic: 'SaaS Marketing Summit panel', duration: 45 },
    ],
    interactions: [
      { date: '2026-03-01', type: 'linkedin', note: 'Commented on growth framework post' },
      { date: '2026-02-20', type: 'meeting', note: 'Zoom — great insights on PLG' },
      { date: '2026-01-15', type: 'email', note: 'Shared competitor positioning analysis' },
    ],
    sharedInterests: ['product-led growth', 'content strategy', 'latin dancing', 'cooking'],
    importantDates: { birthday: '1992-08-30' },
    importance: 6,
    notes: 'Great GTM advisor. Strong network in B2C SaaS.',
    tags: ['marketing', 'gtm', 'advisor'],
    connections: [3, 8],
    upcomingMeeting: null,
    drafts: [{ subject: 'Intro to Brian at HubSpot', preview: 'Elena, following up on that intro you mentioned…' }],
  },
  {
    id: 6, name: 'David Park', role: 'Angel Investor', company: 'Independent',
    initials: 'DP', email: 'david.park@protonmail.com', phone: '+1 206-555-0606',
    school: 'Harvard Business School', industry: 'Angel Investing', vip: false,
    location: 'Seattle, WA',
    lastContact: '2026-01-30',
    meetings: [
      { date: '2026-01-30', type: '1:1', topic: 'Intro call — business overview', duration: 45 },
      { date: '2025-10-15', type: 'group', topic: 'Angel Capital Association event', duration: 60 },
    ],
    interactions: [
      { date: '2026-02-15', type: 'email', note: 'Sent executive summary + cap table' },
      { date: '2026-01-30', type: 'meeting', note: 'Coffee at Starbucks Reserve in Seattle' },
    ],
    sharedInterests: ['angel investing', 'fintech startups', 'golf', 'landscape photography'],
    importantDates: { birthday: '1975-12-05' },
    importance: 7,
    notes: 'Fintech angel with dry powder. Could co-invest alongside Sequoia.',
    tags: ['investor', 'angel', 'fintech'],
    connections: [1, 4],
    upcomingMeeting: null,
    drafts: [],
  },
  {
    id: 7, name: 'Nina Roberts', role: 'VP of Enterprise Sales', company: 'CloudBase',
    initials: 'NR', email: 'nina.roberts@cloudbase.com', phone: '+1 312-555-0707',
    school: 'Northwestern Kellogg', industry: 'Enterprise SaaS', vip: false,
    location: 'Chicago, IL',
    lastContact: '2025-12-15',
    meetings: [
      { date: '2025-12-15', type: '1:1', topic: 'Enterprise sales motion deep-dive', duration: 60 },
    ],
    interactions: [
      { date: '2026-01-10', type: 'linkedin', note: 'Connected after SaaStr webinar' },
      { date: '2025-12-15', type: 'meeting', note: 'Hallway chat → turned into 1hr conversation' },
    ],
    sharedInterests: ['enterprise sales', 'MEDDIC methodology', 'cycling', 'true crime podcasts'],
    importantDates: { birthday: '1988-02-14' },
    importance: 5,
    notes: 'Great enterprise sales playbook resource. Knows Fortune 500 buyers.',
    tags: ['sales', 'enterprise', 'peer'],
    connections: [4, 8],
    upcomingMeeting: null,
    drafts: [],
  },
  {
    id: 8, name: 'Alex Thompson', role: 'Sr. Product Designer', company: 'Figma',
    initials: 'AT', email: 'alex.t@figma.com', phone: '+1 415-555-0808',
    school: 'RISD', industry: 'Design Tools', vip: false,
    location: 'San Francisco, CA',
    lastContact: '2025-11-20',
    meetings: [
      { date: '2025-11-20', type: '1:1', topic: 'Design system review + feedback', duration: 60 },
      { date: '2025-09-05', type: 'group', topic: 'Config 2025 design workshop', duration: 120 },
    ],
    interactions: [
      { date: '2026-02-01', type: 'linkedin', note: 'Liked their component library post' },
      { date: '2025-11-20', type: 'meeting', note: 'Coffee at Sightglass in SoMa' },
    ],
    sharedInterests: ['UX systems design', 'design tokens', 'skateboarding', 'indie music'],
    importantDates: { birthday: '1995-06-12' },
    importance: 5,
    notes: 'Sharp designer. Could be future hire or design advisor.',
    tags: ['design', 'potential-hire', 'community'],
    connections: [5, 7],
    upcomingMeeting: null,
    drafts: [],
  },
]

function computeWarmth(c) {
  const daysSince = Math.max(0, (APP_TODAY - new Date(c.lastContact)) / 86400000)
  const recency = Math.max(0, 30 - daysSince / 5)
  const cutoff90 = new Date(APP_TODAY); cutoff90.setDate(cutoff90.getDate() - 90)
  const freq = c.interactions.filter(i => new Date(i.date) >= cutoff90).length
  const frequency = Math.min(25, freq * 5)
  const depth = Math.min(20, c.meetings.filter(m => m.type === '1:1').length * 7 + c.meetings.filter(m => m.type === 'group').length * 2)
  const shared = Math.min(10, c.sharedInterests.length * 2)
  const imp = (c.importance / 10) * 15
  return Math.round(Math.min(100, recency + frequency + depth + shared + imp))
}

const CONTACTS = RAW_CONTACTS.map(c => ({ ...c, warmth: computeWarmth(c) }))

// Seed goals
const GOAL_CATEGORIES = ['Fundraising', 'Partnerships', 'Team', 'Network', 'Business Dev', 'Personal', 'Learning', 'Other']
const PRIORITY_META = {
  High:   { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',   label: 'High'   },
  Medium: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  label: 'Medium' },
  Low:    { color: '#6b7280', bg: 'rgba(107,114,128,0.12)', label: 'Low'    },
}
const INITIAL_GOALS = [
  { id: 'g1', title: 'Close Series A', category: 'Fundraising', priority: 'High', progress: 65, target: '2026-06-30', contactIds: [2, 6], tags: ['investor', 'vip', 'series-a', 'fintech'], description: 'Secure $8M Series A led by Sequoia. Close by June 30.', notes: 'Term sheet from Sequoia in hand. Finalizing legal review.' },
  { id: 'g2', title: 'Sign 3 Enterprise Partnerships', category: 'Partnerships', priority: 'High', progress: 33, target: '2026-09-30', contactIds: [3], tags: ['partnership', 'enterprise', 'salesforce'], description: 'Land 3 strategic enterprise partnerships to strengthen distribution.', notes: 'Salesforce partnership in LOI phase. 2 more prospects needed.' },
  { id: 'g3', title: 'Build Technical Advisory Board', category: 'Team', priority: 'Medium', progress: 50, target: '2026-06-30', contactIds: [4], tags: ['advisor', 'technical', 'peer-cto'], description: 'Recruit 2 experienced technical advisors (AI/ML and distributed systems).', notes: 'James Okafor as first advisor. Need 1 more for ML/AI.' },
  { id: 'g4', title: 'Reach 50 Strong Relationships', category: 'Network', priority: 'Low', progress: 16, target: '2026-12-31', contactIds: [], tags: ['connector', 'community'], description: 'Expand network to 50 warm relationships (warmth > 60).', notes: '8 contacts now. Target 50 with avg warmth > 60.' },
]

// Seed notes (shown in NotesPage)
const INITIAL_NOTES = [
  { id: 'n1', contactId: 1, date: '2026-04-12', tags: ['fintech', 'series-a'], pinned: true, body: 'Sarah thinks we should focus on enterprise before consumer. Mentioned Marcus is actively looking for fintech deals this quarter. Follow up with a more detailed GTM breakdown.' },
  { id: 'n2', contactId: 2, date: '2026-04-01', tags: ['investor', 'term-sheet'], pinned: false, body: 'Marcus walked through liquidation preferences and pro-rata rights. He wants 1x non-participating. Board seat is on the table. Need to align with co-founder before counter.' },
  { id: 'n3', contactId: 4, date: '2026-03-10', tags: ['technical', 'architecture'], pinned: false, body: 'James recommends gRPC for internal services but REST for public API. Suggested Kafka for event sourcing. Will send over his architecture decision record template.' },
]

const INITIAL_DRAFTS = [
  { id: 'd1', contactId: 1, subject: 'Following up on deck feedback', body: "Hey Sarah,\n\nThanks again for the time last week and the thoughtful feedback on the deck. I've incorporated your suggestions around the market sizing slide and added the cohort retention data you asked for.\n\nWould love 30 mins to walk you through the updated version. Are you free this week?\n\nBest,\nNag", tone: 'friendly', lastEdited: '2026-04-14' },
  { id: 'd2', contactId: 2, subject: 'Term sheet clarification', body: "Marcus,\n\nWanted to follow up on the liquidation preference clause we discussed on Tuesday. Our counsel has reviewed the current 1x non-participating structure and we're aligned on it. The main outstanding item is the pro-rata rights threshold — we'd like to propose $500K minimum rather than $250K.\n\nLet me know if you'd like to schedule a quick call.\n\nBest,\nNag", tone: 'professional', lastEdited: '2026-04-13' },
  { id: 'd3', contactId: 5, subject: 'Intro to Brian at HubSpot', body: "Elena,\n\nFollowing up on that intro you mentioned to Brian Chen at HubSpot. Given our PLG motion and HubSpot's partner ecosystem, I think there's a real fit.\n\nIf you're still happy to make the intro, I can send over a short blurb about what we're building.\n\nThanks!\nNag", tone: 'friendly', lastEdited: '2026-04-10' },
]

// ══════════════════════════════════════════════════════════════════════════════
// DESIGN HELPERS
// ══════════════════════════════════════════════════════════════════════════════
const getTier = s => s >= 80 ? 'hot' : s >= 60 ? 'warm' : s >= 40 ? 'fading' : 'distant'

const TIER_META = {
  hot:     { label: 'Hot',     color: '#ef4444', fill: '#7f1d1d', glow: '#ef4444', badge: 'bg-red-900/50 text-red-300 border border-red-700/50',    dot: 'bg-red-400',   ring: 1 },
  warm:    { label: 'Warm',    color: '#f59e0b', fill: '#78350f', glow: '#f59e0b', badge: 'bg-amber-900/50 text-amber-300 border border-amber-700/50', dot: 'bg-amber-400', ring: 2 },
  fading:  { label: 'Fading',  color: '#3b82f6', fill: '#1e3a5f', glow: '#3b82f6', badge: 'bg-blue-900/50 text-blue-300 border border-blue-700/50',  dot: 'bg-blue-400',  ring: 3 },
  distant: { label: 'Distant', color: '#6b7280', fill: '#111827', glow: '#6b7280', badge: 'bg-gray-800/50 text-gray-400 border border-gray-700/50',  dot: 'bg-gray-500',  ring: 4 },
}
const tm = s => TIER_META[getTier(s)]

function daysAgo(dateStr) {
  const d = Math.round((APP_TODAY - new Date(dateStr)) / 86400000)
  if (d === 0) return 'Today'
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d}d ago`
  if (d < 30) return `${Math.floor(d / 7)}w ago`
  if (d < 365) return `${Math.floor(d / 30)}mo ago`
  return `${Math.floor(d / 365)}y ago`
}

function fmtDate(s) {
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function daysUntil(s) {
  const d = Math.round((new Date(s) - APP_TODAY) / 86400000)
  if (d < 0) return null
  if (d === 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  return `In ${d}d`
}

const INTERACTION_ICON = { email: '✉', linkedin: 'in', meeting: '☕', text: '💬' }

// ══════════════════════════════════════════════════════════════════════════════
// ICONS (inline SVG)
// ══════════════════════════════════════════════════════════════════════════════
const Svg = ({ d, size = 18, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
    {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
  </svg>
)
const IcoDash   = () => <Svg d={['M3 3h7v7H3z','M14 3h7v7h-7z','M14 14h7v7h-7z','M3 14h7v7H3z']} />
const IcoNudge  = () => <Svg d={['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9','M13.73 21a2 2 0 0 1-3.46 0']} />
const IcoPeople = () => <Svg d={['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2','M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8','M23 21v-2a4 4 0 0 0-3-3.87','M16 3.13a4 4 0 0 1 0 7.75']} />
const IcoNet    = () => <Svg d={['M12 2L2 7l10 5 10-5-10-5','M2 17l10 5 10-5','M2 12l10 5 10-5']} />
const IcoIntro  = () => <Svg d={['M17 2l4 4-4 4','M3 11V9a4 4 0 0 1 4-4h14','M7 22l-4-4 4-4','M21 13v2a4 4 0 0 1-4 4H3']} />
const IcoMeet   = () => <Svg d={['M8 2v4','M16 2v4','M3 10h18','M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z']} />
const IcoDraft  = () => <Svg d={['M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7','M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z']} />
const IcoGoals  = () => <Svg d={['M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z','M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z','M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z']} />
const IcoX      = () => <Svg d="M18 6L6 18M6 6l12 12" size={16} />
const IcoLink   = () => <Svg d={['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71','M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71']} size={16} />
const IcoPath   = () => <Svg d="M5 9V5H1m4 4a16 16 0 0 1 14 14m0-14V5h4m-4 4a16 16 0 0 0-14 14" size={16} />
const IcoCursor = () => <Svg d="M5 3l14 9-7 1-4 7-3-17z" size={16} />
const IcoShield = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
)
const IcoUpload = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 16 12 12 8 16" />
    <line x1="12" y1="12" x2="12" y2="21" />
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
  </svg>
)
const IcoCheck = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)
const IcoTrash = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4h6v2" />
  </svg>
)
const IcoEdit = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)
const IcoPlus = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)
const IcoNote = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
)
const IcoSettings = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
)
const IcoGoogle = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
)

// ══════════════════════════════════════════════════════════════════════════════
// SIDEBAR
// ══════════════════════════════════════════════════════════════════════════════
const NAV_ITEMS = [
  { key: 'Dashboard',   Icon: IcoDash },
  { key: 'Nudges',      Icon: IcoNudge,  badge: '3' },
  { key: 'People',      Icon: IcoPeople },
  { key: 'Network',     Icon: IcoNet },
  { key: 'Intros',      Icon: IcoIntro },
  { key: 'Meetings',    Icon: IcoMeet },
  { key: 'Notes',       Icon: IcoNote },
  { key: 'Drafts',      Icon: IcoDraft,  badge: '3' },
  { key: 'Goals',       Icon: IcoGoals },
  { key: 'Add Contact', Icon: IcoPlus },
  { key: 'Import',      Icon: IcoShield },
  { key: 'Settings',    Icon: IcoSettings },
]

function Sidebar({ page, onNav }) {
  return (
    <div className="flex flex-col h-full flex-shrink-0"
      style={{ width: 240, background: '#042C53', borderRight: '1px solid rgba(255,255,255,0.07)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#2563eb,#1d4ed8)' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="2.5" fill="white" />
            <circle cx="4" cy="5" r="2" fill="white" fillOpacity="0.8" />
            <circle cx="20" cy="5" r="2" fill="white" fillOpacity="0.8" />
            <circle cx="4" cy="19" r="2" fill="white" fillOpacity="0.8" />
            <circle cx="20" cy="19" r="2" fill="white" fillOpacity="0.8" />
            <line x1="12" y1="12" x2="4" y2="5"  stroke="white" strokeWidth="1.3" strokeOpacity="0.6" />
            <line x1="12" y1="12" x2="20" y2="5"  stroke="white" strokeWidth="1.3" strokeOpacity="0.6" />
            <line x1="12" y1="12" x2="4" y2="19"  stroke="white" strokeWidth="1.3" strokeOpacity="0.6" />
            <line x1="12" y1="12" x2="20" y2="19" stroke="white" strokeWidth="1.3" strokeOpacity="0.6" />
          </svg>
        </div>
        <div>
          <div className="text-white font-bold text-base leading-none">Conecta</div>
          <div className="text-blue-300 text-xs mt-0.5 font-medium">Relationship OS</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-0.5">
        {NAV_ITEMS.map(({ key, Icon, badge }) => {
          const active = page === key
          return (
            <button key={key} onClick={() => onNav(key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                active ? 'bg-blue-600 text-white shadow-lg' : 'text-blue-200 hover:bg-white/10 hover:text-white'
              }`}>
              <span className={active ? 'text-white' : 'text-blue-300'}><Icon /></span>
              <span className="flex-1 text-left">{key}</span>
              {badge && (
                <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center leading-none">
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">NG</div>
          <div className="min-w-0 flex-1">
            <div className="text-white text-sm font-medium truncate">Nag Garza</div>
            <div className="text-blue-400 text-xs truncate">HBS MBA 2027</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════
function WarmthBar({ score, height = 6 }) {
  const color = tm(score).color
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height, background: 'rgba(255,255,255,0.1)' }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, background: color, boxShadow: `0 0 6px ${color}88` }} />
    </div>
  )
}

function StatCard({ label, value, sub, color = '#3b82f6', icon }) {
  return (
    <div className="rounded-xl p-5 flex flex-col gap-3" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div className="flex items-center justify-between">
        <span className="text-gray-400 text-sm font-medium">{label}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div>
        <div className="text-3xl font-bold text-white" style={{ color }}>{value}</div>
        {sub && <div className="text-gray-500 text-xs mt-1">{sub}</div>}
      </div>
    </div>
  )
}

function Dashboard({ contacts }) {
  const avgWarmth = Math.round(contacts.reduce((s, c) => s + c.warmth, 0) / contacts.length)
  const hotCount = contacts.filter(c => c.warmth >= 80).length
  const coldCount = contacts.filter(c => c.warmth < 50).length

  // Who to reach out to: high importance + lower warmth + longer since contact
  const nudges = [...contacts]
    .map(c => ({ ...c, urgency: (c.importance / 10) * (1 - c.warmth / 100) * Math.min(3, (APP_TODAY - new Date(c.lastContact)) / 86400000 / 30) }))
    .sort((a, b) => b.urgency - a.urgency)
    .slice(0, 4)

  // All interactions sorted by date
  const activity = contacts
    .flatMap(c => c.interactions.map(i => ({ ...i, contact: c })))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8)

  // Upcoming meetings
  const meetings = contacts
    .filter(c => c.upcomingMeeting)
    .map(c => ({ ...c.upcomingMeeting, contact: c }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  // Drafts
  const drafts = contacts.flatMap(c => c.drafts.map(d => ({ ...d, contact: c })))

  return (
    <div className="p-6 overflow-y-auto h-full" style={{ background: '#08172a' }}>
      {/* Header */}
      <div className="mb-6">
        <div className="text-gray-400 text-sm mb-1">{fmtDate(APP_TODAY.toISOString())}</div>
        <h1 className="text-2xl font-bold text-white">Good morning, Nag</h1>
        <p className="text-gray-400 text-sm mt-1">You have <span className="text-blue-400 font-medium">3 nudges</span>, <span className="text-amber-400 font-medium">2 meetings</span> this week, and <span className="text-blue-400 font-medium">3 drafts</span> ready to send.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Contacts" value={contacts.length} sub="in your network" color="#60a5fa" icon="👥" />
        <StatCard label="Avg Warmth" value={`${avgWarmth}%`} sub="across all contacts" color={tm(avgWarmth).color} icon="🌡️" />
        <StatCard label="Hot Contacts" value={hotCount} sub="warmth score 80+" color="#ef4444" icon="🔥" />
        <StatCard label="Need Attention" value={coldCount} sub="warmth score below 50" color="#f59e0b" icon="⚠️" />
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Left col (2/3) */}
        <div className="col-span-2 space-y-5">
          {/* Who to reach out to */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold text-sm">Who to Reach Out To</h2>
              <p className="text-gray-500 text-xs mt-0.5">Prioritized by importance × warmth decay</p>
            </div>
            <div className="divide-y divide-white/5">
              {nudges.map(c => (
                <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/5 transition-colors">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 text-white"
                    style={{ background: tm(c.warmth).fill, border: `1.5px solid ${tm(c.warmth).color}` }}>
                    {c.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-medium">{c.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${tm(c.warmth).badge}`}>{tm(c.warmth).label}</span>
                    </div>
                    <div className="text-gray-500 text-xs mt-0.5">{c.role} at {c.company} · last {daysAgo(c.lastContact)}</div>
                  </div>
                  <div className="w-20 flex-shrink-0">
                    <div className="text-xs text-gray-400 mb-1 text-right">{c.warmth}/100</div>
                    <WarmthBar score={c.warmth} />
                  </div>
                  <button className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg bg-blue-600/30 text-blue-300 hover:bg-blue-600/50 transition-colors border border-blue-600/30">
                    Draft
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold text-sm">Recent Activity</h2>
            </div>
            <div className="divide-y divide-white/5">
              {activity.map((a, i) => (
                <div key={i} className="flex items-start gap-3 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="w-7 h-7 rounded-full bg-blue-900/60 border border-blue-700/40 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                    {INTERACTION_ICON[a.type] || '·'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-200">
                      <span className="text-white font-medium">{a.contact.name}</span>
                      <span className="text-gray-400"> — {a.note}</span>
                    </div>
                    <div className="text-gray-600 text-xs mt-0.5">{fmtDate(a.date)} · {a.type}</div>
                  </div>
                  <div className="text-xs text-gray-600 flex-shrink-0">{daysAgo(a.date)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right col (1/3) */}
        <div className="space-y-5">
          {/* Upcoming meetings */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold text-sm">Upcoming Meetings</h2>
            </div>
            <div className="divide-y divide-white/5">
              {meetings.length === 0 ? (
                <div className="px-5 py-4 text-gray-600 text-sm">No upcoming meetings</div>
              ) : meetings.map((m, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ background: tm(m.contact.warmth).fill, border: `1.5px solid ${tm(m.contact.warmth).color}` }}>
                    {m.contact.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium truncate">{m.contact.name}</div>
                    <div className="text-gray-500 text-xs truncate">{m.topic}</div>
                  </div>
                  <div className="text-xs font-medium flex-shrink-0" style={{ color: '#60a5fa' }}>
                    {daysUntil(m.date)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Drafts ready */}
          <div className="rounded-xl overflow-hidden" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold text-sm">Drafts Ready</h2>
            </div>
            <div className="divide-y divide-white/5">
              {drafts.length === 0 ? (
                <div className="px-5 py-4 text-gray-600 text-sm">No drafts</div>
              ) : drafts.map((d, i) => (
                <div key={i} className="px-5 py-3.5 hover:bg-white/5 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-white text-sm font-medium truncate">{d.contact.name}</span>
                    <span className="text-gray-600 text-xs ml-2 flex-shrink-0">draft</span>
                  </div>
                  <div className="text-blue-300 text-xs font-medium truncate">{d.subject}</div>
                  <div className="text-gray-500 text-xs mt-1 truncate">{d.preview}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Warmth legend */}
          <div className="rounded-xl p-5" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <h2 className="text-white font-semibold text-sm mb-3">Warmth Legend</h2>
            <div className="space-y-2">
              {Object.entries(TIER_META).map(([key, t]) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${t.dot}`} />
                    <span className="text-gray-300 text-xs">{t.label}</span>
                  </div>
                  <span className="text-gray-500 text-xs">
                    {key === 'hot' ? '80–100' : key === 'warm' ? '60–79' : key === 'fading' ? '40–59' : '<40'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// CONTACT SIDE PANEL
// ══════════════════════════════════════════════════════════════════════════════
function ContactPanel({ contact, onClose, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm]       = useState({})
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Reset edit state whenever contact changes
  useEffect(() => {
    setEditing(false)
    setConfirmDelete(false)
  }, [contact?.id])

  if (!contact) return null
  const meta = tm(contact.warmth)

  const startEdit = () => {
    setForm({
      name:             contact.name,
      role:             contact.role,
      company:          contact.company,
      email:            contact.email || '',
      phone:            contact.phone || '',
      school:           contact.school || '',
      industry:         contact.industry || '',
      location:         contact.location || '',
      notes:            contact.notes || '',
      sharedInterests:  (contact.sharedInterests || []).join(', '),
      birthday:         contact.importantDates?.birthday || '',
      workAnniversary:  contact.importantDates?.workAnniversary || '',
      vip:              contact.vip || false,
      tags:             (contact.tags || []).join(', '),
    })
    setEditing(true)
  }

  const saveEdit = () => {
    const updated = {
      ...contact,
      name:            form.name.trim() || contact.name,
      role:            form.role.trim(),
      company:         form.company.trim(),
      email:           form.email.trim(),
      phone:           form.phone.trim(),
      school:          form.school.trim(),
      industry:        form.industry.trim(),
      location:        form.location.trim(),
      notes:           form.notes.trim(),
      sharedInterests: form.sharedInterests.split(',').map(s => s.trim()).filter(Boolean),
      importantDates:  {
        ...(form.birthday          ? { birthday: form.birthday }          : {}),
        ...(form.workAnniversary   ? { workAnniversary: form.workAnniversary } : {}),
      },
      vip:  form.vip,
      tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
    }
    updated.initials = updated.name.trim().split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
    updated.warmth   = computeWarmth(updated)
    onUpdate?.(updated)
    setEditing(false)
  }

  const inp = 'w-full bg-white/10 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 outline-none focus:border-blue-500'
  const lbl = 'text-gray-500 text-xs font-medium uppercase tracking-wide mb-1'

  // ── Edit mode ─────────────────────────────────────────────────────────────
  if (editing) {
    return (
      <div className="flex flex-col h-full overflow-hidden flex-shrink-0" style={{
        width: 320, background: '#0d1f35', borderLeft: '1px solid rgba(255,255,255,0.08)',
      }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <h3 className="text-white font-semibold text-sm">Edit Contact</h3>
          <button onClick={() => setEditing(false)} className="text-gray-400 hover:text-white transition-colors p-1 rounded"><IcoX /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {[
            ['name', 'Full Name', 'text'],
            ['role', 'Title / Role', 'text'],
            ['company', 'Company', 'text'],
            ['email', 'Email', 'email'],
            ['phone', 'Phone', 'tel'],
            ['school', 'School / MBA Program', 'text'],
            ['industry', 'Industry', 'text'],
            ['location', 'Location', 'text'],
          ].map(([field, label, type]) => (
            <div key={field}>
              <div className={lbl}>{label}</div>
              <input type={type} value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} className={inp} />
            </div>
          ))}
          <div>
            <div className={lbl}>Shared Interests (comma-separated)</div>
            <input value={form.sharedInterests} onChange={e => setForm(f => ({ ...f, sharedInterests: e.target.value }))} className={inp} placeholder="e.g. fintech, meditation, hiking" />
          </div>
          <div>
            <div className={lbl}>Birthday (YYYY-MM-DD)</div>
            <input value={form.birthday} onChange={e => setForm(f => ({ ...f, birthday: e.target.value }))} className={inp} placeholder="1990-03-15" />
          </div>
          <div>
            <div className={lbl}>Work Anniversary (YYYY-MM-DD)</div>
            <input value={form.workAnniversary} onChange={e => setForm(f => ({ ...f, workAnniversary: e.target.value }))} className={inp} placeholder="2022-01-15" />
          </div>
          <div>
            <div className={lbl}>Tags (comma-separated)</div>
            <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} className={inp} placeholder="e.g. investor, mentor, connector" />
          </div>
          <div>
            <div className={lbl}>Notes</div>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3}
              className={inp + ' resize-none leading-relaxed'} />
          </div>
          <div className="flex items-center gap-3 py-1">
            <div className={lbl + ' mb-0'}>VIP Contact</div>
            <button onClick={() => setForm(f => ({ ...f, vip: !f.vip }))}
              className={`w-10 h-5 rounded-full transition-colors flex-shrink-0 relative ${form.vip ? 'bg-amber-500' : 'bg-white/20'}`}>
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.vip ? 'left-5' : 'left-0.5'}`} />
            </button>
          </div>
        </div>
        <div className="px-5 py-4 flex gap-2" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <button onClick={saveEdit} className="flex-1 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors">
            Save Changes
          </button>
          <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 text-xs hover:bg-white/20 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    )
  }

  // ── View mode ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full overflow-hidden flex-shrink-0" style={{
      width: 320, background: '#0d1f35', borderLeft: '1px solid rgba(255,255,255,0.08)',
    }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <h3 className="text-white font-semibold text-sm">Contact Profile</h3>
        <div className="flex items-center gap-1">
          <button onClick={startEdit} className="text-gray-400 hover:text-blue-300 transition-colors p-1 rounded" title="Edit">
            <IcoEdit />
          </button>
          {!confirmDelete
            ? <button onClick={() => setConfirmDelete(true)} className="text-gray-400 hover:text-red-400 transition-colors p-1 rounded" title="Delete"><IcoTrash /></button>
            : <div className="flex items-center gap-1">
                <span className="text-red-400 text-xs">Delete?</span>
                <button onClick={() => { onDelete?.(contact.id); onClose() }} className="text-xs px-2 py-0.5 rounded bg-red-700 text-white hover:bg-red-600">Yes</button>
                <button onClick={() => setConfirmDelete(false)} className="text-xs px-2 py-0.5 rounded bg-white/10 text-gray-300 hover:bg-white/20">No</button>
              </div>
          }
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-1 rounded"><IcoX /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Avatar + name */}
        <div className="px-5 py-5 text-center" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="relative inline-block mb-3">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-xl font-bold text-white"
              style={{ background: meta.fill, border: `2px solid ${meta.color}`, boxShadow: `0 0 20px ${meta.glow}55` }}>
              {contact.initials}
            </div>
            {contact.vip && <span className="absolute -top-1 -right-1 text-base" title="VIP">⭐</span>}
          </div>
          <div className="text-white font-semibold text-base">{contact.name}</div>
          <div className="text-gray-400 text-sm mt-0.5">{contact.role}</div>
          <div className="text-blue-400 text-sm">{contact.company}</div>
          <div className="text-gray-600 text-xs mt-1">{contact.location}</div>

          {/* Warmth score */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-gray-400 text-xs">Warmth Score</span>
              <span className="text-xs font-semibold" style={{ color: meta.color }}>{contact.warmth}/100 · {meta.label}</span>
            </div>
            <WarmthBar score={contact.warmth} height={8} />
          </div>

          {/* Quick actions */}
          <div className="flex gap-2 mt-4">
            <button className="flex-1 text-xs py-2 rounded-lg bg-blue-600/30 text-blue-300 border border-blue-600/30 hover:bg-blue-600/50 transition-colors">
              ✉ Draft
            </button>
            <button className="flex-1 text-xs py-2 rounded-lg bg-blue-600/30 text-blue-300 border border-blue-600/30 hover:bg-blue-600/50 transition-colors">
              📅 Schedule
            </button>
          </div>
        </div>

        {/* Details */}
        <div className="p-5 space-y-5">
          {/* Contact info */}
          <div className="space-y-1.5">
            <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Contact Info</div>
            {contact.email && <div className="text-gray-300 text-xs">✉ {contact.email}</div>}
            {contact.phone && <div className="text-gray-300 text-xs">📱 {contact.phone}</div>}
            {contact.school && <div className="text-gray-300 text-xs">🎓 {contact.school}</div>}
            {contact.industry && <div className="text-gray-300 text-xs">🏢 {contact.industry}</div>}
            <div className="text-white text-xs">{fmtDate(contact.lastContact)} <span className="text-gray-500">({daysAgo(contact.lastContact)})</span></div>
          </div>

          {/* Meetings */}
          {contact.meetings.length > 0 && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Meeting History</div>
              <div className="space-y-2">
                {contact.meetings.map((m, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-xs px-1.5 py-0.5 rounded mt-0.5 flex-shrink-0"
                      style={{ background: m.type === '1:1' ? '#1e3a5f' : '#1f2937', color: m.type === '1:1' ? '#93c5fd' : '#9ca3af', border: `1px solid ${m.type === '1:1' ? '#1d4ed8' : '#374151'}` }}>
                      {m.type}
                    </span>
                    <div>
                      <div className="text-gray-300 text-xs">{m.topic}</div>
                      <div className="text-gray-600 text-xs">{fmtDate(m.date)}{m.duration ? ` · ${m.duration}min` : ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactions */}
          {contact.interactions.length > 0 && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Recent Interactions</div>
              <div className="space-y-2">
                {contact.interactions.slice(0, 4).map((i, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded flex items-center justify-center text-xs flex-shrink-0 mt-0.5"
                      style={{ background: '#1e3a5f' }}>
                      {INTERACTION_ICON[i.type] || '·'}
                    </span>
                    <div>
                      <div className="text-gray-300 text-xs">{i.note}</div>
                      <div className="text-gray-600 text-xs">{fmtDate(i.date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shared interests */}
          {contact.sharedInterests?.length > 0 && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Shared Interests</div>
              <div className="flex flex-wrap gap-1.5">
                {contact.sharedInterests.map(s => (
                  <span key={s} className="text-xs px-2 py-1 rounded-full bg-blue-900/40 text-blue-300 border border-blue-800/50">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Important dates */}
          {(contact.importantDates?.birthday || contact.importantDates?.workAnniversary) && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Important Dates</div>
              {contact.importantDates.birthday && (
                <div className="text-gray-300 text-xs mb-1">🎂 Birthday: {fmtDate(contact.importantDates.birthday)}</div>
              )}
              {contact.importantDates.workAnniversary && (
                <div className="text-gray-300 text-xs">💼 Work Anniv: {fmtDate(contact.importantDates.workAnniversary)}</div>
              )}
            </div>
          )}

          {/* Tags */}
          {contact.tags?.length > 0 && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {contact.tags.map(t => (
                  <span key={t} className="text-xs px-2 py-1 rounded bg-gray-800 text-gray-400 border border-gray-700">#{t}</span>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {contact.notes && (
            <div>
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide mb-2">Notes</div>
              <p className="text-gray-400 text-xs leading-relaxed">{contact.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// NETWORK GRAPH (canvas)
// ══════════════════════════════════════════════════════════════════════════════
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function NetworkGraph({ contacts }) {
  const containerRef = useRef(null)
  const canvasRef    = useRef(null)
  const ctxRef       = useRef(null)
  const sizeRef      = useRef({ w: 800, h: 600 })
  const rafRef       = useRef(null)

  // All canvas state lives in refs so rAF loop reads current values without stale closures
  const nodesRef          = useRef([])
  const edgesRef          = useRef([])
  const hoveredRef        = useRef(null)    // node id
  const selIdRef          = useRef(null)    // selected node id (for glow in rAF)
  const dragRef           = useRef({ active: false, nodeId: null, ox: 0, oy: 0 })
  const modeRef           = useRef('default')
  const connectFirstRef   = useRef(null)    // first node id in connect mode
  const pathStartRef      = useRef(null)    // start node id in pathfinder
  const pathIdsRef        = useRef([])      // highlighted path node ids

  // Cluster mode ref — read inside rAF loop
  const clusterModeRef    = useRef('warmth')   // 'warmth' | 'school' | 'company' | 'industry'
  const clusterCentersRef = useRef({})          // groupKey → {x, y, color, label}
  const nodeClusterRef    = useRef({})          // nodeId   → groupKey

  // Cluster sidebar refs
  const sidebarHoveredClusterRef = useRef(null)   // cluster key hovered in sidebar → highlight on canvas
  const sidebarHoveredNodeRef    = useRef(null)   // node id hovered in sidebar → highlight on canvas
  const drilldownClusterRef      = useRef(null)   // cluster key being drilled into (null = overview)
  const hoveredClusterBubbleRef  = useRef(null)   // cluster key whose bubble is hovered on canvas

  // React state for UI (side panel, toolbar)
  const [selectedContact, setSelectedContact] = useState(null)
  const [mode, setMode] = useState('default')
  const [connectStep, setConnectStep] = useState(0)
  const [pathStatus, setPathStatus] = useState('')
  const [clusterMode, setClusterMode] = useState('warmth')

  // Cluster sidebar React state
  const [clusterSidebarData, setClusterSidebarData] = useState([])
  const [sidebarSearch, setSidebarSearch]           = useState('')
  const [expandedClusters, setExpandedClusters]     = useState(new Set())
  const [drilldownCluster, setDrilldownCluster]     = useState(null)
  const [hoveredClusterBubble, setHoveredClusterBubble] = useState(null)
  const [graphLimit, setGraphLimit]                 = useState(20)

  const initGraph = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const { width, height } = container.getBoundingClientRect()
    if (width < 10) return
    sizeRef.current = { w: width, h: height }

    const cx = width / 2, cy = height / 2
    const md = Math.min(width, height)
    // Ring radii — must match the draw-loop constants below
    const ringR = [md * 0.20, md * 0.34, md * 0.47, md * 0.59]

    // Limit to top N by warmth score
    const visibleContacts = [...contacts]
      .sort((a, b) => b.warmth - a.warmth)
      .slice(0, graphLimit)

    const rings = [[], [], [], []]
    visibleContacts.forEach(c => {
      rings[TIER_META[getTier(c.warmth)].ring - 1].push(c)
    })

    const nodes = [{
      id: 'you', name: 'You', initials: 'YOU',
      x: cx, y: cy, vx: 0, vy: 0,
      r: 30, warmth: 100, tier: 'you', fixed: true, contact: null,
      ringRadius: 0,
    }]

    // Use a different angular start per ring (golden-angle spacing) so that
    // single-node rings and 2-node rings don't all land on the vertical axis.
    const GOLDEN = 2.39996   // ≈ 137.5° in radians
    rings.forEach((rc, ri) => {
      const rad    = ringR[ri]
      const start  = ri * GOLDEN            // each ring starts at a unique angle
      rc.forEach((c, i) => {
        const angle = start + (rc.length > 1 ? (i / rc.length) * Math.PI * 2 : 0)
        const tx = cx + rad * Math.cos(angle)
        const ty = cy + rad * Math.sin(angle)
        nodes.push({
          id: c.id, name: c.name, initials: c.initials,
          x: tx + (Math.random() - 0.5) * 8,
          y: ty + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          r: 22, warmth: c.warmth, tier: getTier(c.warmth),
          fixed: false, contact: c,
          ringRadius: rad,   // used by radial-spring physics
        })
      })
    })
    nodesRef.current = nodes

    const edges = []
    const seen = new Set()
    const visibleIds = new Set(visibleContacts.map(c => c.id))
    visibleContacts.forEach(c => {
      ;(c.connections || []).forEach(oid => {
        if (!visibleIds.has(oid)) return   // don't draw edges to hidden nodes
        const key = [Math.min(c.id, oid), Math.max(c.id, oid)].join('-')
        if (!seen.has(key)) { seen.add(key); edges.push({ id: key, from: c.id, to: oid, custom: false }) }
      })
    })
    visibleContacts.filter(c => c.warmth >= 60).forEach(c => {
      edges.push({ id: `you-${c.id}`, from: 'you', to: c.id, custom: false })
    })
    edgesRef.current = edges

    // Build cluster centers for all 4 modes
    buildClusters(clusterModeRef.current, nodes, cx, cy, md)
  }, [contacts, graphLimit])

  const buildClusters = useCallback((cmode, nodes, cx, cy, md) => {
    const CLUSTER_COLORS = [
      '#3b82f6','#ef4444','#f59e0b','#22c55e','#a855f7','#ec4899','#14b8a6','#f97316','#84cc16',
    ]
    const contactNodes = (nodes || nodesRef.current).filter(n => n.id !== 'you')
    const cw = cx * 2 || sizeRef.current.w
    const ch = cy * 2 || sizeRef.current.h
    const radius = Math.min(cw, ch) * 0.30

    const getKey = (n) => {
      if (!n.contact) return 'You'
      if (cmode === 'warmth')   return TIER_META[n.tier]?.label || 'Distant'
      if (cmode === 'company')  return n.contact.company || 'Unknown'
      if (cmode === 'school')   return n.contact.school  || 'Unknown'
      if (cmode === 'industry') return n.contact.industry || 'Unknown'
      return 'All'
    }

    const groups = {}
    contactNodes.forEach(n => {
      const k = getKey(n)
      if (!groups[k]) groups[k] = []
      groups[k].push(n.id)
    })

    const keys = Object.keys(groups)
    const centers = {}
    keys.forEach((k, i) => {
      const angle = (i / keys.length) * Math.PI * 2 - Math.PI / 2
      centers[k] = {
        x: (cw / 2) + radius * Math.cos(angle),
        y: (ch / 2) + radius * Math.sin(angle),
        color: CLUSTER_COLORS[i % CLUSTER_COLORS.length],
        label: k,
        count: groups[k].length,
      }
    })

    const nodeCluster = {}
    contactNodes.forEach(n => { nodeCluster[n.id] = getKey(n) })

    // Add contacts array to each center (used by sidebar + tooltip)
    contactNodes.forEach(n => {
      const k = getKey(n)
      if (centers[k] && n.contact) {
        if (!centers[k].contacts) centers[k].contacts = []
        centers[k].contacts.push(n.contact)
      }
    })

    clusterCentersRef.current = centers
    nodeClusterRef.current    = nodeCluster

    // Build sidebar data array sorted by count desc
    const sidebarArr = Object.values(centers).sort((a, b) => b.count - a.count)
    setClusterSidebarData(sidebarArr)
  }, [])

  // Canvas / resize setup
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const setup = () => {
      const rect = container.getBoundingClientRect()
      if (rect.width < 10) return
      const dpr = window.devicePixelRatio || 1
      canvas.width  = rect.width  * dpr
      canvas.height = rect.height * dpr
      canvas.style.width  = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      const ctx = canvas.getContext('2d')
      ctx.scale(dpr, dpr)
      ctxRef.current  = ctx
      sizeRef.current = { w: rect.width, h: rect.height }
      initGraph()
    }

    setup()
    const ro = new ResizeObserver(setup)
    ro.observe(container)
    return () => ro.disconnect()
  }, [initGraph])

  // Physics — radial spring keeps nodes on their ring; strong repulsion spreads them angularly
  const tick = useCallback(() => {
    const nodes    = nodesRef.current
    const drag     = dragRef.current
    const { w, h } = sizeRef.current
    const cx = w / 2, cy = h / 2
    const cmode  = clusterModeRef.current
    const centers = clusterCentersRef.current
    const nclust  = nodeClusterRef.current

    const RADIAL_SPRING  = 0.055   // pulls node to its ring radius (warmth mode)
    const CLUSTER_SPRING = 0.035   // pulls node toward cluster center
    const REP            = 7000    // strong angular repulsion between nodes
    const FRICTION       = 0.80    // damping

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]

      // YOU is always pinned to the exact center — no drift possible
      if (n.fixed) { n.x = cx; n.y = cy; n.vx = 0; n.vy = 0; continue }
      if (drag.active && drag.nodeId === n.id) continue

      // In drill-down: freeze nodes outside selected cluster
      const drillKey = drilldownClusterRef.current
      if (drillKey && nclust[n.id] !== drillKey) {
        n.vx = 0; n.vy = 0; continue
      }

      let fx = 0, fy = 0

      if (cmode === 'warmth') {
        // Radial spring: pull toward correct ring radius (keeps orbital shape)
        const ndx = n.x - cx, ndy = n.y - cy
        const nd  = Math.sqrt(ndx * ndx + ndy * ndy) || 1
        const err = nd - n.ringRadius
        fx -= RADIAL_SPRING * err * (ndx / nd)
        fy -= RADIAL_SPRING * err * (ndy / nd)
      } else {
        // Cluster spring: pull toward this node's cluster center
        const key = nclust[n.id]
        const ctr = centers[key]
        if (ctr) {
          fx += (ctr.x - n.x) * CLUSTER_SPRING
          fy += (ctr.y - n.y) * CLUSTER_SPRING
        }
      }

      // Node-to-node repulsion: pushes overlapping/adjacent nodes apart
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue
        const o  = nodes[j]
        const dx = n.x - o.x, dy = n.y - o.y
        const d2 = dx * dx + dy * dy + 1
        const d  = Math.sqrt(d2)
        const minD = n.r + o.r + 28
        if (d < minD * 5) {
          const f = REP / d2
          fx += (dx / d) * f
          fy += (dy / d) * f
        }
      }

      n.vx = (n.vx + fx) * FRICTION
      n.vy = (n.vy + fy) * FRICTION
      n.x += n.vx; n.y += n.vy
    }
  }, [])

  // Render loop — reads all state from refs
  useEffect(() => {
    const loop = (ts) => {
      const ctx = ctxRef.current
      if (!ctx) { rafRef.current = requestAnimationFrame(loop); return }

      const { w, h } = sizeRef.current
      const cx = w / 2, cy = h / 2
      const md = Math.min(w, h)
      const t  = ts * 0.001
      const nodes    = nodesRef.current
      const edges    = edgesRef.current
      const hovered  = hoveredRef.current
      const selId    = selIdRef.current
      const pathIds  = pathIdsRef.current
      const cFirst   = connectFirstRef.current
      const pStart   = pathStartRef.current
      const curMode  = modeRef.current
      const curCMode = clusterModeRef.current
      const centers  = clusterCentersRef.current
      const nclust   = nodeClusterRef.current

      tick()

      // ── Background ──────────────────────────────────────────────
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#050f1c'
      ctx.fillRect(0, 0, w, h)

      // Subtle dot grid
      ctx.fillStyle = 'rgba(59,130,246,0.07)'
      for (let gx = 0; gx < w; gx += 40)
        for (let gy = 0; gy < h; gy += 40) {
          ctx.beginPath(); ctx.arc(gx, gy, 1, 0, Math.PI * 2); ctx.fill()
        }

      if (curCMode === 'warmth') {
        // ── Warmth Rings — radii must match initGraph's ringR constants ────
        const ringData = [
          { r: md * 0.20, stroke: 'rgba(239,68,68,0.40)',   fill: 'rgba(239,68,68,0.05)',   label: 'Hot',     lc: 'rgba(239,68,68,0.70)' },
          { r: md * 0.34, stroke: 'rgba(245,158,11,0.32)',  fill: 'rgba(245,158,11,0.04)',  label: 'Warm',    lc: 'rgba(245,158,11,0.62)' },
          { r: md * 0.47, stroke: 'rgba(59,130,246,0.26)',  fill: 'rgba(59,130,246,0.03)',  label: 'Fading',  lc: 'rgba(59,130,246,0.55)' },
          { r: md * 0.59, stroke: 'rgba(107,114,128,0.22)', fill: 'rgba(107,114,128,0.02)', label: 'Distant', lc: 'rgba(107,114,128,0.48)' },
        ]
        ringData.forEach(({ r, stroke, fill, label, lc }) => {
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.fillStyle = fill; ctx.fill()
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.strokeStyle = stroke; ctx.lineWidth = 1.5
          ctx.setLineDash([5, 9]); ctx.stroke(); ctx.setLineDash([])
          ctx.fillStyle = lc; ctx.font = '11px system-ui, sans-serif'
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
          ctx.fillText(label, cx + r + 8, cy)
        })
      } else {
        // ── Cluster bubbles ─────────────────────────────────────────
        Object.values(centers).forEach(ctr => {
          const r = 52
          // Soft filled circle
          const grad = ctx.createRadialGradient(ctr.x, ctr.y, 0, ctr.x, ctr.y, r)
          grad.addColorStop(0, ctr.color + '22')
          grad.addColorStop(1, ctr.color + '00')
          ctx.beginPath(); ctx.arc(ctr.x, ctr.y, r, 0, Math.PI * 2)
          ctx.fillStyle = grad; ctx.fill()
          // Dashed border
          ctx.beginPath(); ctx.arc(ctr.x, ctr.y, r, 0, Math.PI * 2)
          ctx.strokeStyle = ctr.color + '55'; ctx.lineWidth = 1.5
          ctx.setLineDash([4, 7]); ctx.stroke(); ctx.setLineDash([])
          // Label above bubble
          ctx.fillStyle = ctr.color + 'cc'; ctx.font = 'bold 11px system-ui, sans-serif'
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
          ctx.fillText(ctr.label, ctr.x, ctr.y - r - 5)
          ctx.fillStyle = ctr.color + '88'; ctx.font = '10px system-ui, sans-serif'
          ctx.textBaseline = 'top'
          ctx.fillText(`${ctr.count} contact${ctr.count !== 1 ? 's' : ''}`, ctr.x, ctr.y - r - 5 + 14)
        })

        // ── Sidebar hovered cluster highlight ────────────────────────
        const sidebarHovCluster = sidebarHoveredClusterRef.current
        if (sidebarHovCluster && centers[sidebarHovCluster] && curCMode !== 'warmth') {
          const sc = centers[sidebarHovCluster]
          ctx.beginPath(); ctx.arc(sc.x, sc.y, 62, 0, Math.PI * 2)
          ctx.strokeStyle = sc.color + 'cc'; ctx.lineWidth = 2.5
          ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([])
        }
      }

      // ── Edges ───────────────────────────────────────────────────
      edges.forEach(e => {
        const fn = nodes.find(n => n.id === e.from)
        const tn = nodes.find(n => n.id === e.to)
        if (!fn || !tn) return

        const inPath = pathIds.length > 0 &&
          pathIds.indexOf(fn.id) !== -1 && pathIds.indexOf(tn.id) !== -1 &&
          Math.abs(pathIds.indexOf(fn.id) - pathIds.indexOf(tn.id)) === 1

        const fc = fn.tier === 'you' ? '#3b82f6' : TIER_META[fn.tier].color
        const tc2 = tn.tier === 'you' ? '#3b82f6' : TIER_META[tn.tier].color

        if (inPath) {
          ctx.shadowBlur = 12; ctx.shadowColor = '#f59e0b'
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5
        } else {
          ctx.shadowBlur = 0
          const g = ctx.createLinearGradient(fn.x, fn.y, tn.x, tn.y)
          g.addColorStop(0, fc + '33'); g.addColorStop(1, tc2 + '33')
          ctx.strokeStyle = g; ctx.lineWidth = 1
        }
        ctx.beginPath(); ctx.moveTo(fn.x, fn.y); ctx.lineTo(tn.x, tn.y); ctx.stroke()
        ctx.shadowBlur = 0
      })

      // ── Nodes ───────────────────────────────────────────────────
      nodes.forEach(node => {
        // Hide nodes outside drill-down cluster
        const dkey = drilldownClusterRef.current
        if (dkey && node.id !== 'you' && nclust[node.id] !== dkey) return

        // Highlight sidebar-hovered node
        const isSidebarHov = sidebarHoveredNodeRef.current === node.id

        const isHov   = hovered === node.id
        const isSel   = selId   === node.id
        const inPath  = pathIds.includes(node.id)
        const isFirst = cFirst  === node.id || pStart === node.id
        // Each node pulses at a slightly different phase
        const pulse   = 0.45 + 0.55 * Math.sin(t * 1.8 + (typeof node.id === 'number' ? node.id : 99) * 1.7)

        let fillColor, strokeColor, glowColor
        if (node.tier === 'you') {
          fillColor = '#1e3a8a'; strokeColor = '#60a5fa'; glowColor = '#3b82f6'
        } else if (curCMode !== 'warmth') {
          // In cluster mode: color by cluster group
          const key = nclust[node.id]
          const ctr = centers[key]
          const cc  = ctr?.color || '#6b7280'
          fillColor   = cc + '33'
          strokeColor = cc
          glowColor   = cc
        } else {
          const m = TIER_META[node.tier]
          fillColor = m.fill; strokeColor = m.color; glowColor = m.glow
        }

        const activeGlow = isFirst ? '#f59e0b' : inPath ? '#f59e0b' : glowColor

        // ── Pass 1: radial gradient aura (hot/warm/you get a visible halo) ──
        const auraSize = {
          you: 18, hot: 16, warm: 12, fading: 7, distant: 4,
        }[node.tier] ?? 6
        if (auraSize > 4 || isHov || isSel) {
          const auraR = node.r + auraSize + (isHov || isSel ? 10 : 0)
          const aura  = ctx.createRadialGradient(node.x, node.y, node.r * 0.4, node.x, node.y, auraR)
          const baseA = { you: 0.40, hot: 0.38, warm: 0.28, fading: 0.14, distant: 0.08 }[node.tier] ?? 0.10
          const a     = Math.round((baseA + 0.15 * pulse) * 255).toString(16).padStart(2, '0')
          aura.addColorStop(0, activeGlow + a)
          aura.addColorStop(1, activeGlow + '00')
          ctx.beginPath(); ctx.arc(node.x, node.y, auraR, 0, Math.PI * 2)
          ctx.fillStyle = aura; ctx.fill()
        }

        // ── Pass 2: shadowBlur glow ──────────────────────────────────
        const baseBlur = { you: 22, hot: 26, warm: 20, fading: 12, distant: 6 }[node.tier] ?? 8
        ctx.shadowBlur  = (isHov ? 42 : isSel ? 36 : isFirst || inPath ? 32 : baseBlur) * pulse
        ctx.shadowColor = activeGlow

        // ── Pass 3: node circle ──────────────────────────────────────
        ctx.beginPath(); ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2)
        ctx.fillStyle = fillColor; ctx.fill()

        ctx.strokeStyle = isHov || isSel || isSidebarHov ? '#ffffff' : isFirst ? '#f59e0b' : strokeColor
        ctx.lineWidth   = isHov || isSel || isSidebarHov ? 2.5 : 2
        ctx.stroke()
        ctx.shadowBlur = 0

        // ── Pass 4: initials text ────────────────────────────────────
        ctx.fillStyle     = '#ffffff'
        ctx.font          = `bold ${node.tier === 'you' ? 10 : 9}px system-ui, sans-serif`
        ctx.textAlign     = 'center'
        ctx.textBaseline  = 'middle'
        ctx.fillText(node.initials, node.x, node.y)

        // ── Pass 5: name label — always visible, brighter on hover ──
        if (node.tier !== 'you') {
          const labelAlpha = isHov || isSel ? 1.0 : 0.72
          ctx.fillStyle    = `rgba(210,225,255,${labelAlpha})`
          ctx.font         = `${isHov || isSel ? 'bold ' : ''}11px system-ui, sans-serif`
          ctx.textAlign    = 'center'
          ctx.textBaseline = 'top'
          // Soft glow behind label text on hover
          if (isHov || isSel) {
            ctx.shadowBlur = 10; ctx.shadowColor = glowColor
          }
          ctx.fillText(node.name, node.x, node.y + node.r + 5)
          ctx.shadowBlur = 0
        }
      })

      // ── Cluster bubble hover popup ───────────────────────────────
      const hovCluster = hoveredClusterBubbleRef.current
      if (hovCluster && centers[hovCluster] && curCMode !== 'warmth') {
        const hc  = centers[hovCluster]
        const cls = hc.contacts || []
        const shown = cls.slice(0, 5)
        const more  = cls.length - shown.length
        const pw = 170, lh = 16, pad = 10
        const ph  = pad * 2 + 14 + shown.length * lh + (more > 0 ? lh : 0)
        let px = hc.x + 66, py = hc.y - ph / 2
        if (px + pw > w - 4) px = hc.x - 66 - pw
        py = Math.max(4, Math.min(py, h - ph - 4))

        ctx.fillStyle = 'rgba(4,20,45,0.97)'
        roundRect(ctx, px, py, pw, ph, 7); ctx.fill()
        ctx.strokeStyle = hc.color + '77'; ctx.lineWidth = 1; ctx.stroke()

        ctx.textAlign = 'left'; ctx.textBaseline = 'top'
        ctx.fillStyle = hc.color; ctx.font = 'bold 11px system-ui'
        ctx.fillText(hc.label, px + pad, py + pad)
        shown.forEach((contact, i) => {
          ctx.fillStyle = '#d1d5db'; ctx.font = '10px system-ui'
          ctx.fillText(contact.name, px + pad, py + pad + 14 + i * lh)
          ctx.fillStyle = '#6b7280'
          ctx.fillText(contact.role.slice(0, 22), px + pad + 95, py + pad + 14 + i * lh)
        })
        if (more > 0) {
          ctx.fillStyle = '#6b7280'; ctx.font = 'italic 10px system-ui'
          ctx.fillText(`+${more} more`, px + pad, py + pad + 14 + shown.length * lh)
        }
      }

      // ── Mode indicators ─────────────────────────────────────────
      if (curMode === 'connect' && cFirst !== null) {
        const fn2 = nodes.find(n => n.id === cFirst)
        if (fn2) {
          ctx.strokeStyle = 'rgba(245,158,11,0.5)'
          ctx.lineWidth   = 1.5; ctx.setLineDash([4, 6])
          ctx.beginPath(); ctx.arc(fn2.x, fn2.y, fn2.r + 8, 0, Math.PI * 2); ctx.stroke()
          ctx.setLineDash([])
        }
      }

      // ── Hover Tooltip ───────────────────────────────────────────
      if (hovered !== null && curMode === 'default') {
        const hn = nodes.find(n => n.id === hovered)
        if (hn && hn.contact) {
          const c   = hn.contact
          const tw  = 210, th = 108, pad = 12
          let tx    = hn.x + hn.r + 12
          let ty    = hn.y - th / 2
          if (tx + tw > w - 8) tx = hn.x - hn.r - tw - 12
          ty = Math.max(8, Math.min(ty, h - th - 8))

          ctx.fillStyle = 'rgba(4,28,57,0.97)'
          roundRect(ctx, tx, ty, tw, th, 8); ctx.fill()
          ctx.strokeStyle = TIER_META[getTier(c.warmth)].color + '66'
          ctx.lineWidth = 1; ctx.stroke()

          ctx.textAlign    = 'left'
          ctx.textBaseline = 'top'
          ctx.fillStyle    = '#fff'; ctx.font = 'bold 12px sans-serif'
          ctx.fillText(c.name, tx + pad, ty + pad)
          ctx.fillStyle = '#93c5fd'; ctx.font = '10px sans-serif'
          ctx.fillText(`${c.role} · ${c.company}`, tx + pad, ty + pad + 17)
          ctx.fillStyle = TIER_META[getTier(c.warmth)].color; ctx.font = 'bold 10px sans-serif'
          ctx.fillText(`${TIER_META[getTier(c.warmth)].label}  ${c.warmth}/100`, tx + pad, ty + pad + 36)
          ctx.fillStyle = '#6b7280'; ctx.font = '10px sans-serif'
          ctx.fillText(`Last contact: ${daysAgo(c.lastContact)}`, tx + pad, ty + pad + 54)
          ctx.fillText(`${c.meetings.filter(m => m.type === '1:1').length} 1:1s  ·  ${c.interactions.length} interactions`, tx + pad, ty + pad + 70)
          ctx.fillStyle = '#374151'
          ctx.fillText('Click to open  ·  Drag to move', tx + pad, ty + pad + 86)
        }
      }

      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [tick])

  // ── Mouse helpers ──────────────────────────────────────────────
  const getPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const hitNode = (pos) => {
    const nodes = nodesRef.current
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i]
      const dx = pos.x - n.x, dy = pos.y - n.y
      if (Math.sqrt(dx * dx + dy * dy) <= n.r) return n
    }
    return null
  }

  const onMouseMove = useCallback((e) => {
    const pos = getPos(e)
    const drag = dragRef.current
    if (drag.active) {
      const n = nodesRef.current.find(nd => nd.id === drag.nodeId)
      if (n && !n.fixed) {
        n.x = pos.x - drag.ox; n.y = pos.y - drag.oy
        n.vx = 0; n.vy = 0
      }
      return
    }
    const hit = hitNode(pos)
    hoveredRef.current = hit ? hit.id : null
    canvasRef.current.style.cursor = hit ? 'pointer' : modeRef.current !== 'default' ? 'crosshair' : 'default'

    // Detect cluster bubble hover (non-warmth mode)
    const cmode2 = clusterModeRef.current
    const drillK = drilldownClusterRef.current
    if (cmode2 !== 'warmth' && !drillK) {
      const centers2 = clusterCentersRef.current
      let foundCluster = null
      for (const [key, ctr] of Object.entries(centers2)) {
        const dx2 = pos.x - ctr.x, dy2 = pos.y - ctr.y
        if (Math.sqrt(dx2 * dx2 + dy2 * dy2) <= 58) { foundCluster = key; break }
      }
      hoveredClusterBubbleRef.current = foundCluster
      if (foundCluster !== hoveredClusterBubble) setHoveredClusterBubble(foundCluster)
      if (foundCluster) canvasRef.current.style.cursor = 'pointer'
    } else {
      hoveredClusterBubbleRef.current = null
    }
  }, [hoveredClusterBubble])

  const onMouseDown = useCallback((e) => {
    if (e.button !== 0) return
    const pos = getPos(e)
    const n   = hitNode(pos)
    if (n && !n.fixed) {
      dragRef.current = { active: true, nodeId: n.id, ox: pos.x - n.x, oy: pos.y - n.y }
    }
  }, [])

  const onMouseUp = useCallback(() => {
    const drag = dragRef.current
    if (drag.active) {
      // Persist drag position as new target
      const n = nodesRef.current.find(nd => nd.id === drag.nodeId)
      if (n) { n.targetX = n.x; n.targetY = n.y }
    }
    dragRef.current = { active: false, nodeId: null, ox: 0, oy: 0 }
  }, [])

  const onClick = useCallback((e) => {
    if (dragRef.current.active) return
    const pos  = getPos(e)
    const node = hitNode(pos)
    const cm   = modeRef.current

    if (cm === 'connect') {
      if (!node) return
      if (!connectFirstRef.current) {
        connectFirstRef.current = node.id
        setConnectStep(1)
      } else {
        const a = connectFirstRef.current, b = node.id
        if (a !== b) {
          const ka = typeof a === 'number' ? a : 0, kb = typeof b === 'number' ? b : 0
          const key = `${Math.min(ka, kb)}-${Math.max(ka, kb)}`
          const exists = edgesRef.current.some(ed =>
            (ed.from === a && ed.to === b) || (ed.from === b && ed.to === a))
          if (!exists) edgesRef.current = [...edgesRef.current, { id: `custom-${Date.now()}`, from: a, to: b, custom: true }]
        }
        connectFirstRef.current = null
        setConnectStep(0)
      }
      return
    }

    if (cm === 'pathfinder') {
      if (!node) {
        pathStartRef.current = null; pathIdsRef.current = []
        setPathStatus(''); return
      }
      if (!pathStartRef.current) {
        pathStartRef.current = node.id
        pathIdsRef.current   = []
        setPathStatus(`Start: ${node.name || 'You'} — click end node`)
      } else {
        const start = pathStartRef.current, end = node.id
        if (start === end) { pathStartRef.current = null; pathIdsRef.current = []; setPathStatus(''); return }

        // BFS
        const adj = new Map()
        nodesRef.current.forEach(n => adj.set(n.id, []))
        edgesRef.current.forEach(ed => {
          adj.get(ed.from)?.push(ed.to)
          adj.get(ed.to)?.push(ed.from)
        })
        const queue = [[start]], visited = new Set([start])
        let found = null
        while (queue.length && !found) {
          const path = queue.shift()
          const last = path[path.length - 1]
          if (last === end) { found = path; break }
          for (const nb of (adj.get(last) || []))
            if (!visited.has(nb)) { visited.add(nb); queue.push([...path, nb]) }
        }

        pathIdsRef.current = found || []
        const startNode = nodesRef.current.find(n => n.id === start)
        if (found) {
          const names = found.map(id => { const n = nodesRef.current.find(x => x.id === id); return n?.name || n?.initials || id })
          setPathStatus(`Path: ${names.join(' → ')}`)
        } else {
          setPathStatus(`No path found from ${startNode?.name || 'You'} to ${node.name}`)
        }
        pathStartRef.current = null
      }
      return
    }

    // Cluster bubble click — drill down
    const cmode3 = clusterModeRef.current
    const drillK2 = drilldownClusterRef.current
    if (cmode3 !== 'warmth' && !drillK2 && cm === 'default') {
      const centers3 = clusterCentersRef.current
      const nclust3  = nodeClusterRef.current
      for (const [key, ctr] of Object.entries(centers3)) {
        const dx3 = pos.x - ctr.x, dy3 = pos.y - ctr.y
        if (Math.sqrt(dx3 * dx3 + dy3 * dy3) <= 58) {
          // Drill into this cluster — spread its nodes in a circle
          drilldownClusterRef.current = key
          setDrilldownCluster(key)
          const { w: dw, h: dh } = sizeRef.current
          const dcx = dw / 2, dcy = dh / 2
          const clusterNodes = nodesRef.current.filter(n => n.id !== 'you' && nclust3[n.id] === key)
          const dmd = Math.min(dw, dh)
          const drad = dmd * 0.32
          const GOLDEN2 = 2.39996
          clusterNodes.forEach((n, i) => {
            const angle = GOLDEN2 * i
            n.x = dcx + drad * Math.cos(angle) + (Math.random() - 0.5) * 10
            n.y = dcy + drad * Math.sin(angle) + (Math.random() - 0.5) * 10
            n.ringRadius = drad
            n.vx = (Math.random() - 0.5) * 2
            n.vy = (Math.random() - 0.5) * 2
          })
          selIdRef.current = null; setSelectedContact(null)
          return
        }
      }
    }
    // Exit drill-down when clicking canvas empty space
    if (cmode3 !== 'warmth' && drillK2 && cm === 'default' && !node) {
      drilldownClusterRef.current = null
      setDrilldownCluster(null)
      // Restore ring radii
      buildClusters(cmode3, nodesRef.current, sizeRef.current.w / 2, sizeRef.current.h / 2, Math.min(sizeRef.current.w, sizeRef.current.h))
      nodesRef.current.filter(n => !n.fixed).forEach(n => {
        n.vx += (Math.random() - 0.5) * 3
        n.vy += (Math.random() - 0.5) * 3
      })
      return
    }

    // Default mode
    if (!node || node.id === 'you') {
      selIdRef.current = null; setSelectedContact(null)
    } else {
      selIdRef.current = node.id; setSelectedContact(node.contact)
    }
  }, [buildClusters])

  const setModeAndReset = (m) => {
    modeRef.current       = m
    connectFirstRef.current = null
    pathStartRef.current  = null
    pathIdsRef.current    = []
    setMode(m); setConnectStep(0); setPathStatus('')
    if (m !== 'default') { selIdRef.current = null; setSelectedContact(null) }
  }

  const setClusterModeAndRebuild = (cm) => {
    clusterModeRef.current = cm
    drilldownClusterRef.current = null
    hoveredClusterBubbleRef.current = null
    setClusterMode(cm)
    setDrilldownCluster(null)
    setHoveredClusterBubble(null)
    buildClusters(cm, nodesRef.current, sizeRef.current.w / 2, sizeRef.current.h / 2, Math.min(sizeRef.current.w, sizeRef.current.h))
    nodesRef.current.forEach(n => {
      if (!n.fixed) { n.vx += (Math.random() - 0.5) * 3; n.vy += (Math.random() - 0.5) * 3 }
    })
  }

  const modeBtn = (key, label, Icon) => (
    <button key={key} onClick={() => setModeAndReset(key)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
        mode === key ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-300 hover:bg-white/20'
      }`}>
      <Icon />{label}
    </button>
  )

  const clusterBtn = (key, label) => (
    <button key={key} onClick={() => setClusterModeAndRebuild(key)}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
        clusterMode === key ? 'bg-indigo-600 text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'
      }`}>
      {label}
    </button>
  )

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-1.5 px-5 py-2.5 flex-shrink-0"
          style={{ background: '#08172a', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center gap-3">
            <span className="text-white text-sm font-semibold">Network</span>
            <div className="flex gap-2">
              {modeBtn('default',    'Navigate', IcoCursor)}
              {modeBtn('connect',    'Connect',  IcoLink)}
              {modeBtn('pathfinder', 'Path Find',IcoPath)}
            </div>
            {connectStep === 1 && <span className="text-amber-400 text-xs ml-2">Select second node to connect…</span>}
            {pathStatus && <span className="text-blue-300 text-xs ml-2">{pathStatus}</span>}
            <div className="ml-auto flex items-center gap-3">
              {clusterMode === 'warmth' && Object.entries(TIER_META).map(([k, v]) => (
                <div key={k} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: v.color, boxShadow: `0 0 6px ${v.glow}` }} />
                  <span className="text-gray-400 text-xs">{v.label}</span>
                </div>
              ))}
            </div>
          </div>
          {/* Row 2: cluster mode + limit selector */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-gray-600 text-xs">Cluster by:</span>
              {clusterBtn('warmth',   'Warmth')}
              {clusterBtn('school',   'School')}
              {clusterBtn('company',  'Company')}
              {clusterBtn('industry', 'Industry')}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-600 text-xs">Show top:</span>
              {[10, 20, 50, contacts.length].map(n => {
                const label = n === contacts.length ? 'All' : String(n)
                const active = graphLimit === n || (n === contacts.length && graphLimit >= contacts.length)
                return (
                  <button key={label} onClick={() => setGraphLimit(n)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                      active ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'
                    }`}>{label}</button>
                )
              })}
              <span className="text-gray-700 text-xs ml-1">
                ({Math.min(graphLimit, contacts.length)}/{contacts.length})
              </span>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div ref={containerRef} className="flex-1 overflow-hidden relative">
          <canvas ref={canvasRef}
            onMouseMove={onMouseMove}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onClick={onClick}
            onMouseLeave={onMouseUp}
            style={{ display: 'block', width: '100%', height: '100%' }}
          />
        </div>
      </div>

      {/* Contact Panel (higher priority over cluster sidebar) */}
      {selectedContact && (
        <ContactPanel contact={selectedContact} onClose={() => { selIdRef.current = null; setSelectedContact(null) }} />
      )}

      {/* Cluster Sidebar */}
      {clusterMode !== 'warmth' && !selectedContact && (
        <div className="flex flex-col h-full flex-shrink-0 overflow-hidden" style={{ width: 280, background: '#0a1929', borderLeft: '1px solid rgba(255,255,255,0.07)' }}>
          {/* Header */}
          <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            {drilldownCluster
              ? <div className="flex items-center gap-2">
                  <button onClick={() => { drilldownClusterRef.current = null; setDrilldownCluster(null); buildClusters(clusterMode, nodesRef.current, sizeRef.current.w/2, sizeRef.current.h/2, Math.min(sizeRef.current.w, sizeRef.current.h)); nodesRef.current.filter(n=>!n.fixed).forEach(n=>{n.vx+=(Math.random()-0.5)*3;n.vy+=(Math.random()-0.5)*3}) }}
                    className="text-gray-400 hover:text-white p-1 rounded transition-colors">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>
                  <span className="text-white font-semibold text-sm truncate">{drilldownCluster}</span>
                </div>
              : <div>
                  <div className="text-white font-semibold text-sm mb-2">Clusters</div>
                  <input value={sidebarSearch} onChange={e => setSidebarSearch(e.target.value)}
                    placeholder="Search contacts…"
                    className="w-full bg-white/10 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 outline-none focus:border-blue-500" />
                  <div className="text-gray-600 text-xs mt-1.5">{contacts.length} contacts total</div>
                </div>
            }
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {drilldownCluster ? (
              // Drill-down contact list
              (clusterSidebarData.find(cl => cl.label === drilldownCluster)?.contacts || [])
                .filter(c => !sidebarSearch || c.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
                .map(c => {
                  const m = tm(c.warmth)
                  return (
                    <div key={c.id}
                      onClick={() => { selIdRef.current = c.id; setSelectedContact(c) }}
                      onMouseEnter={() => { sidebarHoveredNodeRef.current = c.id }}
                      onMouseLeave={() => { sidebarHoveredNodeRef.current = null }}
                      className="flex items-center gap-2.5 px-4 py-2.5 cursor-pointer hover:bg-white/5 transition-colors">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                        style={{ background: m.fill, border: `1.5px solid ${m.color}` }}>
                        {c.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-white text-xs font-medium truncate">{c.name}</div>
                        <div className="text-gray-500 text-xs truncate">{c.role}</div>
                      </div>
                      <span className="text-xs font-semibold flex-shrink-0" style={{ color: m.color }}>{c.warmth}</span>
                    </div>
                  )
                })
            ) : (
              // Cluster overview list
              clusterSidebarData
                .filter(cl => !sidebarSearch || (cl.contacts || []).some(c => c.name.toLowerCase().includes(sidebarSearch.toLowerCase())))
                .map(cl => {
                  const isExpanded = expandedClusters.has(cl.label)
                  const filteredContacts = (cl.contacts || []).filter(c => !sidebarSearch || c.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
                  const avgWarmth = filteredContacts.length > 0 ? Math.round(filteredContacts.reduce((s, c) => s + c.warmth, 0) / filteredContacts.length) : 0
                  return (
                    <div key={cl.label}>
                      <div
                        className="flex items-center gap-2.5 px-4 py-2.5 cursor-pointer hover:bg-white/5 transition-colors"
                        onMouseEnter={() => { sidebarHoveredClusterRef.current = cl.label }}
                        onMouseLeave={() => { sidebarHoveredClusterRef.current = null }}>
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cl.color, boxShadow: `0 0 6px ${cl.color}` }} />
                        <div className="flex-1 min-w-0" onClick={() => setExpandedClusters(prev => { const s = new Set(prev); isExpanded ? s.delete(cl.label) : s.add(cl.label); return s })}>
                          <div className="flex items-center gap-2">
                            <span className="text-white text-xs font-medium truncate">{cl.label}</span>
                            <span className="text-gray-600 text-xs">{filteredContacts.length}</span>
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <div className="h-1 rounded-full flex-1 overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                              <div className="h-full rounded-full" style={{ width: `${avgWarmth}%`, background: tm(avgWarmth).color }} />
                            </div>
                            <span className="text-xs flex-shrink-0" style={{ color: tm(avgWarmth).color }}>{avgWarmth}</span>
                          </div>
                        </div>
                        <button onClick={() => setExpandedClusters(prev => { const s = new Set(prev); isExpanded ? s.delete(cl.label) : s.add(cl.label); return s })}
                          className="text-gray-600 hover:text-gray-300 transition-colors flex-shrink-0">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                            style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
                            <polyline points="6 9 12 15 18 9"/>
                          </svg>
                        </button>
                      </div>
                      {isExpanded && filteredContacts.map(c => {
                        const m = tm(c.warmth)
                        return (
                          <div key={c.id}
                            onClick={() => { selIdRef.current = c.id; setSelectedContact(c) }}
                            onMouseEnter={() => { sidebarHoveredNodeRef.current = c.id }}
                            onMouseLeave={() => { sidebarHoveredNodeRef.current = null }}
                            className="flex items-center gap-2 pl-9 pr-4 py-2 cursor-pointer hover:bg-white/5 transition-colors"
                            style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                              style={{ background: m.fill, border: `1.5px solid ${m.color}` }}>
                              {c.initials}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-white text-xs truncate">{c.name}</div>
                              <div className="text-gray-600 text-xs truncate">{c.role}</div>
                            </div>
                            <span className="text-xs flex-shrink-0" style={{ color: m.color }}>{c.warmth}</span>
                          </div>
                        )
                      })}
                    </div>
                  )
                })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// PEOPLE PAGE
// ══════════════════════════════════════════════════════════════════════════════
function PeoplePage({ contacts, onDeleteContact, onUpdateContact }) {
  const [search, setSearch]   = useState('')
  const [sort, setSort]       = useState('warmth-desc')
  const [page, setPage]       = useState(1)
  const [selected, setSelected] = useState(null)
  const PER_PAGE = 25

  // Keep selected in sync if contact was updated
  useEffect(() => {
    if (selected) {
      const updated = contacts.find(c => c.id === selected.id)
      if (updated) setSelected(updated)
      else setSelected(null)
    }
  }, [contacts])

  // Reset page on search/sort change
  useEffect(() => { setPage(1) }, [search, sort])

  const sorted = useMemo(() => {
    const q = search.toLowerCase()
    const filtered = q
      ? contacts.filter(c =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q))
      : contacts
    return [...filtered].sort((a, b) => {
      if (sort === 'az')           return a.name.localeCompare(b.name)
      if (sort === 'za')           return b.name.localeCompare(a.name)
      if (sort === 'recent')       return new Date(b.lastContact) - new Date(a.lastContact)
      if (sort === 'least-recent') return new Date(a.lastContact) - new Date(b.lastContact)
      if (sort === 'warmth-asc')   return a.warmth - b.warmth
      return b.warmth - a.warmth  // warmth-desc (default)
    })
  }, [contacts, search, sort])

  const totalPages = Math.ceil(sorted.length / PER_PAGE)
  const visible    = sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const SORT_OPTS = [
    { key: 'warmth-desc',  label: 'Highest Warmth' },
    { key: 'warmth-asc',   label: 'Lowest Warmth' },
    { key: 'az',           label: 'A → Z' },
    { key: 'za',           label: 'Z → A' },
    { key: 'recent',       label: 'Most Recent' },
    { key: 'least-recent', label: 'Least Recent' },
  ]

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex-shrink-0" style={{ background: '#08172a', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-white text-xl font-bold">People</h1>
              <div className="text-gray-500 text-xs mt-0.5">{sorted.length} contact{sorted.length !== 1 ? 's' : ''}{search ? ` matching "${search}"` : ''}</div>
            </div>
          </div>
          {/* Search */}
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, company, or role…"
            className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-blue-500 mb-3" />
          {/* Sort buttons */}
          <div className="flex flex-wrap gap-1.5">
            {SORT_OPTS.map(o => (
              <button key={o.key} onClick={() => setSort(o.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  sort === o.key ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}>{o.label}</button>
            ))}
          </div>
        </div>

        {/* Contact rows */}
        <div className="flex-1 overflow-y-auto" style={{ background: '#08172a' }}>
          {visible.length === 0 && (
            <div className="text-center py-20 text-gray-600">
              <div className="text-3xl mb-2">🔍</div>
              <div className="font-medium">No contacts found</div>
            </div>
          )}
          {visible.map(c => {
            const m = tm(c.warmth)
            const isSelected = selected?.id === c.id
            return (
              <div key={c.id}
                onClick={() => setSelected(isSelected ? null : c)}
                className="flex items-center gap-4 px-5 py-3.5 cursor-pointer hover:bg-white/5 transition-colors group relative"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: isSelected ? 'rgba(37,99,235,0.08)' : 'transparent' }}>
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                    style={{ background: m.fill, border: `2px solid ${m.color}`, boxShadow: `0 0 10px ${m.glow}44` }}>
                    {c.initials}
                  </div>
                  {c.vip && <span className="absolute -top-0.5 -right-0.5 text-xs">⭐</span>}
                </div>
                {/* Name + role + company */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-white text-sm font-semibold truncate">{c.name}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded flex-shrink-0 ${m.badge}`}>{m.label}</span>
                  </div>
                  <div className="text-gray-400 text-xs truncate">{c.role} · {c.company}</div>
                  {/* Tags */}
                  {(c.tags || []).length > 0 && (
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {(c.tags || []).slice(0, 4).map(t => (
                        <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-gray-800/80 text-gray-500">#{t}</span>
                      ))}
                    </div>
                  )}
                </div>
                {/* Warmth bar */}
                <div className="w-28 flex-shrink-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold" style={{ color: m.color }}>{c.warmth}</span>
                    <span className="text-gray-600 text-xs">{daysAgo(c.lastContact)}</span>
                  </div>
                  <WarmthBar score={c.warmth} height={5} />
                </div>
                {/* Delete button */}
                <button
                  onClick={e => { e.stopPropagation(); onDeleteContact?.(c.id); if (isSelected) setSelected(null) }}
                  className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60"
                  title="Delete">
                  <IcoTrash size={13} />
                </button>
              </div>
            )
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 px-5 py-4">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/10 text-gray-300 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                ← Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                .reduce((acc, p, i, arr) => {
                  if (i > 0 && p - arr[i - 1] > 1) acc.push('…')
                  acc.push(p); return acc
                }, [])
                .map((p, i) => typeof p === 'string'
                  ? <span key={`e${i}`} className="text-gray-600 text-xs px-1">…</span>
                  : <button key={p} onClick={() => setPage(p)}
                      className={`w-8 h-7 rounded-lg text-xs font-medium transition-all ${p === page ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-300 hover:bg-white/20'}`}>
                      {p}
                    </button>
                )
              }
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/10 text-gray-300 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                Next →
              </button>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <ContactPanel
          contact={selected}
          onClose={() => setSelected(null)}
          onUpdate={c => { onUpdateContact?.(c); setSelected(c) }}
          onDelete={id => { onDeleteContact?.(id); setSelected(null) }}
        />
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// NUDGES PAGE
// ══════════════════════════════════════════════════════════════════════════════
function NudgesPage({ contacts }) {
  const nudges = [
    ...contacts.filter(c => c.warmth < 50 && c.importance >= 7).map(c => ({
      contact: c, type: 'reactivate',
      title: `Reconnect with ${c.name}`,
      reason: `Warmth dropped to ${c.warmth}. Last contacted ${daysAgo(c.lastContact)}.`,
      action: 'Send a warm check-in',
      urgency: 'high',
    })),
    ...contacts.filter(c => c.upcomingMeeting).map(c => ({
      contact: c, type: 'prep',
      title: `Prep for ${c.name} on ${fmtDate(c.upcomingMeeting.date)}`,
      reason: `${c.upcomingMeeting.topic} — ${daysUntil(c.upcomingMeeting.date)}`,
      action: 'Review notes & context',
      urgency: 'medium',
    })),
    ...contacts.filter(c => {
      const bday = c.importantDates?.birthday
      if (!bday) return false
      const next = new Date(bday); next.setFullYear(2026)
      const d = Math.round((next - APP_TODAY) / 86400000)
      return d >= 0 && d <= 14
    }).map(c => ({
      contact: c, type: 'birthday',
      title: `${c.name}'s birthday coming up`,
      reason: `Birthday on ${fmtDate(c.importantDates.birthday)}`,
      action: 'Send a note',
      urgency: 'low',
    })),
  ]

  const urgencyColor = { high: '#ef4444', medium: '#f59e0b', low: '#3b82f6' }
  const urgencyBg    = { high: 'bg-red-900/30 border-red-700/30', medium: 'bg-amber-900/30 border-amber-700/30', low: 'bg-blue-900/30 border-blue-700/30' }

  return (
    <div className="p-6 overflow-y-auto h-full" style={{ background: '#08172a' }}>
      <div className="mb-6">
        <h1 className="text-white text-xl font-bold">Nudges</h1>
        <p className="text-gray-400 text-sm mt-1">Relationship actions prioritized for you today</p>
      </div>
      <div className="space-y-3">
        {nudges.map((n, i) => (
          <div key={i} className={`rounded-xl p-4 border ${urgencyBg[n.urgency]}`}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                style={{ background: tm(n.contact.warmth).fill, border: `1.5px solid ${tm(n.contact.warmth).color}` }}>
                {n.contact.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-semibold text-sm">{n.title}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: urgencyColor[n.urgency] + '33', color: urgencyColor[n.urgency] }}>{n.urgency}</span>
                </div>
                <p className="text-gray-400 text-xs mb-2">{n.reason}</p>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 text-xs">Suggested: {n.action}</span>
                  <button className="text-xs px-3 py-1 rounded-lg bg-blue-600/30 text-blue-300 border border-blue-600/30 hover:bg-blue-600/50 transition-colors ml-auto">
                    Act Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {nudges.length === 0 && (
          <div className="text-center py-16 text-gray-600">
            <div className="text-4xl mb-3">🎉</div>
            <div className="text-lg font-medium">All caught up!</div>
            <div className="text-sm mt-1">No nudges right now. Check back later.</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// INTROS PAGE
// ══════════════════════════════════════════════════════════════════════════════
function IntrosPage({ contacts }) {
  const [drafted, setDrafted] = useState(new Set())

  // Dynamically find intro opportunities: pairs with no connection but shared context
  const opportunities = useMemo(() => {
    if (contacts.length < 2) return []
    const result = []
    const seen = new Set()

    for (let i = 0; i < contacts.length; i++) {
      for (let j = i + 1; j < contacts.length; j++) {
        const a = contacts[i], b = contacts[j]
        const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`
        if (seen.has(key)) continue
        seen.add(key)

        // Skip if they're already directly connected
        if ((a.connections || []).includes(b.id)) continue

        // Score the intro opportunity
        const reasons = []
        const sharedInterests = (a.sharedInterests || []).filter(s => (b.sharedInterests || []).includes(s))
        if (sharedInterests.length > 0) reasons.push(`Shared interests: ${sharedInterests.slice(0, 2).join(', ')}`)
        if (a.school && b.school && a.school === b.school) reasons.push(`Both from ${a.school}`)
        if (a.industry && b.industry && a.industry === b.industry) reasons.push(`Both in ${a.industry}`)
        if (a.company !== b.company && a.industry && b.industry && a.industry === b.industry)
          reasons.push(`${a.company} × ${b.company} synergy in ${a.industry}`)

        const score = reasons.length + (a.importance + b.importance) / 20 + (a.warmth + b.warmth) / 200
        if (reasons.length > 0 || score > 0.9) {
          const reason = reasons.length
            ? reasons.join(' · ')
            : `${a.role} at ${a.company} + ${b.role} at ${b.company} — high-value network connection`
          result.push({ from: a, to: b, reason, score })
        }
      }
    }
    return result.sort((a, b) => b.score - a.score).slice(0, 8)
  }, [contacts])

  if (contacts.length < 2) return (
    <div className="h-full flex items-center justify-center" style={{ background: '#08172a' }}>
      <div className="text-center text-gray-600">
        <div className="text-4xl mb-3">🤝</div>
        <div className="font-medium">Add at least 2 contacts to see intro opportunities</div>
      </div>
    </div>
  )

  return (
    <div className="p-6 overflow-y-auto h-full" style={{ background: '#08172a' }}>
      <div className="mb-6">
        <h1 className="text-white text-xl font-bold">Introductions</h1>
        <p className="text-gray-400 text-sm mt-1">{opportunities.length} high-value connections you can facilitate</p>
      </div>
      {opportunities.length === 0 ? (
        <div className="text-center py-16 text-gray-600">
          <div className="text-3xl mb-3">✅</div>
          <div>All your contacts are already well connected.</div>
        </div>
      ) : (
        <div className="space-y-4">
          {opportunities.map((o, i) => {
            const isDrafted = drafted.has(`${o.from.id}-${o.to.id}`)
            return (
              <div key={i} className="rounded-xl p-5 transition-all"
                style={{ background: '#0d1f35', border: `1px solid ${isDrafted ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.07)'}` }}>
                <div className="flex items-center gap-3 mb-3">
                  {/* Person A */}
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                      style={{ background: tm(o.from.warmth).fill, border: `2px solid ${tm(o.from.warmth).color}` }}>
                      {o.from.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-white text-sm font-semibold truncate">{o.from.name}</div>
                      <div className="text-gray-500 text-xs truncate">{o.from.role} · {o.from.company}</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center flex-shrink-0 px-2">
                    <div className="text-blue-400 text-xl leading-none">⇄</div>
                    <div className="text-gray-700 text-xs mt-0.5">intro</div>
                  </div>

                  {/* Person B */}
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                      style={{ background: tm(o.to.warmth).fill, border: `2px solid ${tm(o.to.warmth).color}` }}>
                      {o.to.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-white text-sm font-semibold truncate">{o.to.name}</div>
                      <div className="text-gray-500 text-xs truncate">{o.to.role} · {o.to.company}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => setDrafted(prev => { const s = new Set(prev); s.add(`${o.from.id}-${o.to.id}`); return s })}
                    className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      isDrafted
                        ? 'bg-green-900/30 text-green-400 border-green-700/40'
                        : 'bg-blue-600/30 text-blue-300 border-blue-600/30 hover:bg-blue-600/50'
                    }`}>
                    {isDrafted ? '✓ Drafted' : 'Draft Intro'}
                  </button>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-blue-500 text-xs mt-0.5">💡</span>
                  <p className="text-gray-400 text-xs leading-relaxed">{o.reason}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// MEETINGS PAGE
// ══════════════════════════════════════════════════════════════════════════════
function MeetingsPage({ contacts }) {
  const upcoming = contacts.filter(c => c.upcomingMeeting)
    .map(c => ({ ...c.upcomingMeeting, contact: c }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  const past = contacts.flatMap(c => c.meetings.map(m => ({ ...m, contact: c })))
    .sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <div className="p-6 overflow-y-auto h-full" style={{ background: '#08172a' }}>
      <h1 className="text-white text-xl font-bold mb-6">Meetings</h1>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">Upcoming</h2>
          <div className="space-y-3">
            {upcoming.map((m, i) => (
              <div key={i} className="rounded-xl p-4" style={{ background: '#0d1f35', border: '1px solid rgba(59,130,246,0.2)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                    style={{ background: tm(m.contact.warmth).fill, border: `1.5px solid ${tm(m.contact.warmth).color}` }}>
                    {m.contact.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-semibold">{m.contact.name}</div>
                    <div className="text-gray-400 text-xs">{m.topic}</div>
                  </div>
                  <div>
                    <div className="text-blue-400 text-xs font-semibold">{daysUntil(m.date)}</div>
                    <div className="text-gray-600 text-xs text-right">{m.type}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">Past Meetings</h2>
          <div className="space-y-2">
            {past.map((m, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 px-4 rounded-lg hover:bg-white/5 transition-colors"
                style={{ border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                  style={{ background: tm(m.contact.warmth).fill }}>
                  {m.contact.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-gray-300 text-xs font-medium">{m.contact.name} · {m.topic}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{
                    background: m.type === '1:1' ? '#1e3a5f' : '#1f2937',
                    color: m.type === '1:1' ? '#93c5fd' : '#9ca3af',
                  }}>{m.type}</span>
                  <span className="text-gray-600 text-xs">{daysAgo(m.date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// DRAFTS PAGE
// ══════════════════════════════════════════════════════════════════════════════
const TONE_OPTIONS = ['professional', 'friendly', 'casual', 'formal', 'concise']

function DraftsPage({ contacts, drafts, onAddDraft, onUpdateDraft, onDeleteDraft }) {
  const [activeDraftId, setActiveDraftId] = useState(drafts[0]?.id || null)
  const [editingFields, setEditingFields] = useState({})  // draftId → { subject, body, tone }
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [showNewForm, setShowNewForm]     = useState(false)
  const [newForm, setNewForm]             = useState({ contactId: '', subject: '', body: '', tone: 'professional' })

  const contactMap = Object.fromEntries(contacts.map(c => [c.id, c]))

  const activeDraft = drafts.find(d => d.id === activeDraftId) || drafts[0] || null

  // When a draft is selected, seed its edit buffer if not already there
  const openDraft = (d) => {
    setActiveDraftId(d.id)
    if (!editingFields[d.id]) {
      setEditingFields(prev => ({ ...prev, [d.id]: { subject: d.subject, body: d.body, tone: d.tone } }))
    }
    setShowNewForm(false)
  }

  const getEdits = (d) => editingFields[d.id] || { subject: d.subject, body: d.body, tone: d.tone }

  const isDirty = (d) => {
    const e = editingFields[d.id]
    if (!e) return false
    return e.subject !== d.subject || e.body !== d.body || e.tone !== d.tone
  }

  const saveDraft = (d) => {
    const e = editingFields[d.id]
    if (!e) return
    onUpdateDraft({ ...d, ...e, lastEdited: APP_TODAY.toISOString().split('T')[0] })
    setEditingFields(prev => { const n = { ...prev }; delete n[d.id]; return n })
  }

  const discardEdits = (d) => {
    setEditingFields(prev => { const n = { ...prev }; delete n[d.id]; return n })
  }

  const deleteDraft = (id) => {
    onDeleteDraft(id)
    setConfirmDelete(null)
    const remaining = drafts.filter(d => d.id !== id)
    setActiveDraftId(remaining[0]?.id || null)
  }

  const handleCreate = () => {
    if (!newForm.subject.trim() && !newForm.body.trim()) return
    const d = {
      id: `d${Date.now()}`,
      contactId: newForm.contactId ? Number(newForm.contactId) : null,
      subject: newForm.subject.trim() || '(No subject)',
      body: newForm.body,
      tone: newForm.tone,
      lastEdited: APP_TODAY.toISOString().split('T')[0],
    }
    onAddDraft(d)
    setNewForm({ contactId: '', subject: '', body: '', tone: 'professional' })
    setShowNewForm(false)
    setActiveDraftId(d.id)
  }

  const wordCount = (text) => text.trim() ? text.trim().split(/\s+/).length : 0

  const inp = 'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-blue-500'

  return (
    <div className="flex h-full overflow-hidden" style={{ background: '#08172a' }}>
      {/* ── Left panel: draft list ── */}
      <div className="w-72 flex-shrink-0 flex flex-col" style={{ borderRight: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="px-4 py-4 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center justify-between mb-0">
            <div>
              <h1 className="text-white text-base font-bold">Drafts</h1>
              <p className="text-gray-500 text-xs mt-0.5">{drafts.length} saved</p>
            </div>
            <button onClick={() => { setShowNewForm(true); setActiveDraftId(null) }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors">
              <IcoPlus size={12} /> New
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {drafts.map(d => {
            const contact = d.contactId ? contactMap[d.contactId] : null
            const dirty   = isDirty(d)
            return (
              <div key={d.id} onClick={() => openDraft(d)}
                className={`px-4 py-3.5 cursor-pointer transition-colors relative ${activeDraftId === d.id && !showNewForm ? 'bg-blue-900/25 border-l-2 border-blue-500' : 'hover:bg-white/5'}`}>
                <div className="flex items-center gap-2 mb-1">
                  {contact ? (
                    <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                      style={{ background: tm(contact.warmth).fill }}>
                      {contact.initials[0]}
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-gray-700 flex-shrink-0" />
                  )}
                  <span className="text-white text-xs font-medium truncate flex-1">{contact?.name || 'No contact'}</span>
                  {dirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" title="Unsaved changes" />}
                </div>
                <div className="text-blue-300 text-xs truncate">{getEdits(d).subject || '(No subject)'}</div>
                <div className="text-gray-600 text-xs mt-0.5">{d.lastEdited ? daysAgo(d.lastEdited) : ''}</div>
              </div>
            )
          })}
          {drafts.length === 0 && !showNewForm && (
            <div className="px-5 py-8 text-gray-600 text-sm text-center">No drafts yet</div>
          )}
        </div>
      </div>

      {/* ── Right panel: editor ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {showNewForm ? (
          /* ── New draft form ── */
          <div className="flex flex-col h-full">
            <div className="px-6 py-4 flex-shrink-0 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold text-sm">New Draft</h2>
              <button onClick={() => setShowNewForm(false)} className="text-gray-400 hover:text-white transition-colors p-1 rounded"><IcoX /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="text-gray-500 text-xs block mb-1">To (contact)</label>
                <select value={newForm.contactId} onChange={e => setNewForm(f => ({ ...f, contactId: e.target.value }))} className={inp}>
                  <option value="">— No contact —</option>
                  {contacts.map(c => <option key={c.id} value={c.id}>{c.name} — {c.email}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-500 text-xs block mb-1">Subject</label>
                <input value={newForm.subject} onChange={e => setNewForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="Email subject…" className={inp} />
              </div>
              <div>
                <label className="text-gray-500 text-xs block mb-1">Tone</label>
                <div className="flex gap-2 flex-wrap">
                  {TONE_OPTIONS.map(t => (
                    <button key={t} onClick={() => setNewForm(f => ({ ...f, tone: t }))}
                      className={`px-3 py-1 rounded-full text-xs capitalize transition-all ${newForm.tone === t ? 'bg-blue-600 text-white' : 'bg-white/10 text-gray-400 hover:bg-white/15'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-gray-500 text-xs block mb-1">Body</label>
                <textarea value={newForm.body} onChange={e => setNewForm(f => ({ ...f, body: e.target.value }))}
                  placeholder="Start writing…" rows={12}
                  className={inp + ' resize-none leading-relaxed font-mono text-xs'} />
                <div className="text-gray-600 text-xs mt-1">{wordCount(newForm.body)} words</div>
              </div>
            </div>
            <div className="px-6 py-4 flex gap-3 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button onClick={handleCreate} disabled={!newForm.subject.trim() && !newForm.body.trim()}
                className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                Save Draft
              </button>
              <button onClick={() => setShowNewForm(false)} className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        ) : activeDraft ? (
          /* ── Draft editor ── */
          (() => {
            const d       = activeDraft
            const e       = getEdits(d)
            const contact = d.contactId ? contactMap[d.contactId] : null
            const dirty   = isDirty(d)
            const wc      = wordCount(e.body)
            return (
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="px-6 py-3.5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="flex items-center gap-3 mb-2.5">
                    {contact && (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                          style={{ background: tm(contact.warmth).fill, border: `1.5px solid ${tm(contact.warmth).color}` }}>
                          {contact.initials}
                        </div>
                        <div>
                          <span className="text-white text-xs font-medium">{contact.name}</span>
                          <span className="text-gray-500 text-xs ml-2">{contact.email}</span>
                        </div>
                      </div>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <span className="text-gray-600 text-xs">Last edited {d.lastEdited ? daysAgo(d.lastEdited) : '—'}</span>
                      {dirty && <span className="text-amber-400 text-xs">● unsaved</span>}
                    </div>
                  </div>
                  {/* Subject line — editable */}
                  <input
                    value={e.subject}
                    onChange={ev => setEditingFields(prev => ({ ...prev, [d.id]: { ...getEdits(d), subject: ev.target.value } }))}
                    placeholder="Subject…"
                    className="w-full bg-transparent text-white text-sm font-semibold placeholder-gray-600 outline-none border-b border-transparent focus:border-white/20 pb-0.5 transition-colors"
                  />
                </div>

                {/* Tone selector */}
                <div className="px-6 py-2 flex items-center gap-2 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <span className="text-gray-600 text-xs mr-1">Tone:</span>
                  {TONE_OPTIONS.map(t => (
                    <button key={t} onClick={() => setEditingFields(prev => ({ ...prev, [d.id]: { ...getEdits(d), tone: t } }))}
                      className={`px-2.5 py-0.5 rounded-full text-xs capitalize transition-all ${e.tone === t ? 'bg-blue-600/60 text-blue-200' : 'text-gray-500 hover:text-gray-300'}`}>
                      {t}
                    </button>
                  ))}
                </div>

                {/* Body — editable */}
                <div className="flex-1 overflow-hidden p-6">
                  <textarea
                    value={e.body}
                    onChange={ev => setEditingFields(prev => ({ ...prev, [d.id]: { ...getEdits(d), body: ev.target.value } }))}
                    className="w-full h-full bg-transparent text-gray-200 text-sm leading-relaxed outline-none resize-none font-mono placeholder-gray-600"
                    placeholder="Start writing…"
                    spellCheck
                  />
                </div>

                {/* Footer */}
                <div className="px-6 py-3.5 flex items-center gap-3 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                  <span className="text-gray-600 text-xs">{wc} {wc === 1 ? 'word' : 'words'}</span>
                  <div className="flex gap-2 ml-auto">
                    {dirty && (
                      <button onClick={() => discardEdits(d)} className="px-3 py-1.5 rounded-lg text-gray-400 text-xs hover:bg-white/15 transition-colors" style={{ background: 'rgba(255,255,255,0.08)' }}>
                        Discard
                      </button>
                    )}
                    <button onClick={() => saveDraft(d)} disabled={!dirty}
                      className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${dirty ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}>
                      Save
                    </button>
                    {confirmDelete === d.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-gray-400 text-xs">Delete?</span>
                        <button onClick={() => deleteDraft(d.id)} className="text-xs px-2 py-1 rounded bg-red-700 text-white hover:bg-red-600">Yes</button>
                        <button onClick={() => setConfirmDelete(null)} className="text-xs px-2 py-1 rounded bg-white/10 text-gray-300">No</button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmDelete(d.id)} className="px-3 py-1.5 rounded-lg bg-white/5 text-gray-500 text-xs hover:text-red-400 hover:bg-white/10 transition-colors">
                        <IcoTrash size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })()
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-600">
            <div className="text-center">
              <div className="text-4xl mb-3">✉️</div>
              <div className="text-sm">Select a draft or create a new one</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// GOALS PAGE
// ══════════════════════════════════════════════════════════════════════════════
const CATEGORY_COLORS = {
  Fundraising: '#ef4444', Partnerships: '#f59e0b', Team: '#8b5cf6',
  Network: '#3b82f6', 'Business Dev': '#f97316', Personal: '#ec4899',
  Learning: '#14b8a6', Other: '#6b7280',
}

function GoalsPage({ contacts, goals, onAddGoal, onUpdateGoal, onDeleteGoal }) {
  const EMPTY_FORM = { title: '', description: '', category: 'Network', priority: 'Medium', progress: 0, target: '', contactIds: [], tags: '', notes: '' }
  const [editing, setEditing]          = useState(null)
  const [form, setForm]                = useState(EMPTY_FORM)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const contactMap = Object.fromEntries(contacts.map(c => [c.id, c]))

  const startEdit = (g) => {
    setForm({
      title: g.title, description: g.description || '', category: g.category,
      priority: g.priority || 'Medium', progress: g.progress,
      target: g.target, contactIds: g.contactIds || [],
      tags: (g.tags || []).join(', '), notes: g.notes || '',
    })
    setEditing(g.id)
  }
  const startNew  = () => { setForm(EMPTY_FORM); setEditing('new') }
  const cancelEdit = () => { setEditing(null); setForm(EMPTY_FORM) }

  const saveGoal = () => {
    if (!form.title.trim()) return
    const payload = {
      ...form,
      title:       form.title.trim(),
      description: form.description.trim(),
      notes:       form.notes.trim(),
      tags:        form.tags.split(',').map(s => s.trim()).filter(Boolean),
    }
    if (editing === 'new') {
      onAddGoal({ ...payload, id: `g${Date.now()}` })
    } else {
      onUpdateGoal({ ...goals.find(g => g.id === editing), ...payload })
    }
    cancelEdit()
  }

  const toggleContact = (id) => {
    setForm(f => ({
      ...f,
      contactIds: f.contactIds.includes(id) ? f.contactIds.filter(x => x !== id) : [...f.contactIds, id],
    }))
  }

  const inp = 'w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-blue-500'

  // ── Edit / New form ─────────────────────────────────────────────────────────
  if (editing) {
    const catColor = CATEGORY_COLORS[form.category] || '#6b7280'
    const priMeta  = PRIORITY_META[form.priority]   || PRIORITY_META.Medium
    return (
      <div className="h-full overflow-y-auto" style={{ background: '#08172a' }}>
        <div className="max-w-xl mx-auto p-6">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={cancelEdit} className="text-gray-500 hover:text-gray-300 transition-colors p-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <h1 className="text-white font-bold text-lg">{editing === 'new' ? 'New Goal' : 'Edit Goal'}</h1>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-xs block mb-1">Goal Title *</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Close Series A" className={inp} autoFocus />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2} placeholder="What does success look like?" className={inp + ' resize-none'} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-gray-400 text-xs block mb-1">Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className={inp}>
                  {GOAL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">Priority</label>
                <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} className={inp}>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs block mb-1">Target Date</label>
                <input type="date" value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} className={inp} />
              </div>
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-2">
                Progress: <span className="font-bold" style={{ color: catColor }}>{form.progress}%</span>
              </label>
              <input type="range" min="0" max="100" value={form.progress}
                onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))}
                className="w-full accent-blue-500" />
              <div className="w-full h-2 rounded-full overflow-hidden mt-2" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${form.progress}%`, background: catColor, boxShadow: `0 0 8px ${catColor}66` }} />
              </div>
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Tags <span className="text-gray-600">(comma-separated — used to match relevant contacts)</span></label>
              <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                placeholder="e.g. investor, fintech, series-a" className={inp} />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3} placeholder="Context, blockers, next steps…" className={inp + ' resize-none'} />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-2">Key Contacts</label>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
                {contacts.map(c => {
                  const m = tm(c.warmth)
                  const selected = form.contactIds.includes(c.id)
                  return (
                    <button key={c.id} onClick={() => toggleContact(c.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                        selected ? 'border-blue-500/60 bg-blue-900/30 text-white' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                      }`}>
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background: m.fill, border: `1px solid ${m.color}` }}>
                        {c.initials[0]}
                      </div>
                      {c.name.split(' ')[0]}
                      {selected && <span className="text-blue-400 ml-0.5">✓</span>}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={saveGoal} disabled={!form.title.trim()}
                className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all ${form.title.trim() ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white/10 text-gray-600 cursor-not-allowed'}`}>
                {editing === 'new' ? 'Create Goal' : 'Save Changes'}
              </button>
              <button onClick={cancelEdit}
                className="px-5 py-2.5 rounded-xl bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Goals list ──────────────────────────────────────────────────────────────
  const completedGoals = goals.filter(g => g.progress >= 100)
  const activeGoals    = goals.filter(g => g.progress < 100)
    .sort((a, b) => {
      const pri = { High: 0, Medium: 1, Low: 2 }
      return (pri[a.priority] ?? 1) - (pri[b.priority] ?? 1)
    })

  const GoalCard = ({ g }) => {
    const catColor = CATEGORY_COLORS[g.category] || '#6b7280'
    const priMeta  = PRIORITY_META[g.priority]   || PRIORITY_META.Medium
    const keyContacts  = (g.contactIds || []).map(id => contactMap[id]).filter(Boolean)
    const dueIn = g.target ? Math.round((new Date(g.target) - APP_TODAY) / 86400000) : null

    // Rank contacts by tag overlap with this goal
    const goalTags = new Set((g.tags || []).map(t => t.toLowerCase()))
    const rankedContacts = goalTags.size > 0
      ? [...contacts]
          .map(c => {
            const overlap = (c.tags || []).filter(t => goalTags.has(t.toLowerCase())).length
            return { ...c, overlap }
          })
          .filter(c => c.overlap > 0 && !keyContacts.find(k => k.id === c.id))
          .sort((a, b) => b.overlap - a.overlap || b.warmth - a.warmth)
          .slice(0, 3)
      : []

    return (
      <div className="rounded-xl p-5 group relative transition-all"
        style={{ background: '#0d1f35', border: `1px solid ${g.progress >= 100 ? 'rgba(34,197,94,0.25)' : 'rgba(255,255,255,0.07)'}` }}>
        {/* Action buttons */}
        <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => startEdit(g)} className="p-1.5 rounded-lg bg-white/10 text-gray-400 hover:text-blue-300 hover:bg-white/20 transition-colors">
            <IcoEdit size={13} />
          </button>
          {confirmDelete === g.id
            ? <div className="flex items-center gap-1">
                <button onClick={() => { onDeleteGoal(g.id); setConfirmDelete(null) }} className="text-xs px-2 py-0.5 rounded bg-red-700 text-white hover:bg-red-600">Yes</button>
                <button onClick={() => setConfirmDelete(null)} className="text-xs px-2 py-0.5 rounded bg-white/10 text-gray-300">No</button>
              </div>
            : <button onClick={() => setConfirmDelete(g.id)} className="p-1.5 rounded-lg bg-white/10 text-gray-400 hover:text-red-400 hover:bg-white/20 transition-colors">
                <IcoTrash size={13} />
              </button>
          }
        </div>

        <div className="flex items-start justify-between mb-3 pr-16">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h3 className="text-white font-semibold">{g.title}</h3>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0" style={{ background: catColor + '22', color: catColor }}>{g.category}</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0" style={{ background: priMeta.bg, color: priMeta.color }}>{priMeta.label}</span>
              {g.progress >= 100 && <span className="text-xs px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 border border-green-700/40">✓ Done</span>}
            </div>
            {g.description && <p className="text-gray-300 text-xs leading-relaxed mb-1">{g.description}</p>}
            {g.notes && <p className="text-gray-500 text-xs leading-relaxed">{g.notes}</p>}
          </div>
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-gray-500 text-xs">Progress</span>
            <div className="flex items-center gap-3">
              {dueIn !== null && (
                <span className={`text-xs ${dueIn < 14 ? 'text-red-400' : dueIn < 30 ? 'text-amber-400' : 'text-gray-500'}`}>
                  {dueIn < 0 ? `${Math.abs(dueIn)}d overdue` : dueIn === 0 ? 'Due today' : `${dueIn}d left`} · {fmtDate(g.target)}
                </span>
              )}
              <span className="font-bold text-xs" style={{ color: catColor }}>{g.progress}%</span>
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${g.progress}%`, background: catColor, boxShadow: `0 0 8px ${catColor}66` }} />
          </div>
          <div className="flex gap-1 mt-2">
            {[0, 25, 50, 75, 100].map(pct => (
              <button key={pct} onClick={() => onUpdateGoal({ ...g, progress: pct })}
                className={`flex-1 py-0.5 rounded text-xs transition-all ${g.progress === pct ? 'text-white font-semibold' : 'text-gray-600 hover:text-gray-300'}`}
                style={{ background: g.progress === pct ? catColor + '33' : 'transparent' }}>
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Key contacts + ranked contacts */}
        {(keyContacts.length > 0 || rankedContacts.length > 0) && (
          <div className="pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            {keyContacts.length > 0 && (
              <div className="flex items-center gap-2 mb-2">
                <span className="text-gray-600 text-xs w-20 flex-shrink-0">Key contacts</span>
                {keyContacts.map(c => (
                  <div key={c.id} className="flex items-center gap-1" title={c.name}>
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: tm(c.warmth).fill, border: `1px solid ${tm(c.warmth).color}` }}>
                      {c.initials[0]}
                    </div>
                    <span className="text-gray-400 text-xs">{c.name.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            )}
            {rankedContacts.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-gray-600 text-xs w-20 flex-shrink-0">By tag match</span>
                {rankedContacts.map(c => (
                  <div key={c.id} className="flex items-center gap-1" title={`${c.name} — ${c.overlap} matching tag${c.overlap > 1 ? 's' : ''}`}>
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white opacity-70"
                      style={{ background: tm(c.warmth).fill, border: `1px solid ${tm(c.warmth).color}` }}>
                      {c.initials[0]}
                    </div>
                    <span className="text-gray-500 text-xs">{c.name.split(' ')[0]}</span>
                    <span className="text-gray-700 text-xs">×{c.overlap}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-6 overflow-y-auto h-full" style={{ background: '#08172a' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-xl font-bold">Goals</h1>
          <p className="text-gray-400 text-sm mt-1">{activeGoals.length} active · {completedGoals.length} completed</p>
        </div>
        <button onClick={startNew}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">
          <IcoPlus size={14} /> New Goal
        </button>
      </div>

      {goals.length === 0 && (
        <div className="text-center py-20 text-gray-600">
          <div className="text-4xl mb-3">🎯</div>
          <div className="font-medium text-lg">No goals yet</div>
          <div className="text-sm mt-1">Set a goal to track your progress toward key outcomes</div>
          <button onClick={startNew} className="mt-4 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">
            Create your first goal
          </button>
        </div>
      )}

      {activeGoals.length > 0 && (
        <div className="space-y-4 mb-8">
          {activeGoals.map(g => <GoalCard key={g.id} g={g} />)}
        </div>
      )}

      {completedGoals.length > 0 && (
        <div>
          <div className="text-gray-600 text-xs font-semibold uppercase tracking-wide mb-3">Completed</div>
          <div className="space-y-3 opacity-70">
            {completedGoals.map(g => <GoalCard key={g.id} g={g} />)}
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// CSV PARSER  (pure, no libraries)
// ══════════════════════════════════════════════════════════════════════════════

// Splits one CSV line, respecting double-quoted fields that may contain commas.
function splitCSVLine(line) {
  const cols = []
  let cur = '', inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      // Handle escaped quotes ("")
      if (inQ && line[i + 1] === '"') { cur += '"'; i++ }
      else inQ = !inQ
    } else if (ch === ',' && !inQ) {
      cols.push(cur.trim()); cur = ''
    } else {
      cur += ch
    }
  }
  cols.push(cur.trim())
  return cols
}

// Convert a LinkedIn date string ("15 Jan 2023" / "2023-01-15" / etc.) → "YYYY-MM-DD"
function parseLiDate(str) {
  if (!str) return null
  const d = new Date(str)
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  return null
}

// Returns { rows: [...], error: string|null }
function parseLinkedInCSV(text) {
  const lines = text.split(/\r?\n/)

  // Find the header row — LinkedIn sometimes prepends "Notes:" preamble lines
  let headerIdx = -1
  for (let i = 0; i < lines.length; i++) {
    const low = lines[i].toLowerCase()
    if (low.includes('first name') || low.includes('firstname')) {
      headerIdx = i; break
    }
  }
  if (headerIdx === -1) {
    return { rows: [], error: 'Could not find LinkedIn column headers (First Name, Last Name…). Make sure this is a LinkedIn Connections export.' }
  }

  const headers = splitCSVLine(lines[headerIdx]).map(h =>
    h.toLowerCase().replace(/[^a-z]/g, '')
  )

  // Flexible column resolver — tolerates minor header variations
  const colIdx = (...candidates) => {
    for (const c of candidates) {
      const idx = headers.indexOf(c.toLowerCase().replace(/[^a-z]/g, ''))
      if (idx !== -1) return idx
    }
    return -1
  }

  const COL = {
    first:  colIdx('First Name', 'FirstName', 'first'),
    last:   colIdx('Last Name', 'LastName', 'last'),
    email:  colIdx('Email Address', 'Email', 'EmailAddress'),
    co:     colIdx('Company', 'Organization', 'org'),
    pos:    colIdx('Position', 'Title', 'JobTitle', 'role'),
    date:   colIdx('Connected On', 'ConnectedOn', 'Connection Date', 'Date'),
  }

  const rows = []
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const cells = splitCSVLine(line)

    const first = COL.first >= 0 ? (cells[COL.first] || '') : ''
    const last  = COL.last  >= 0 ? (cells[COL.last]  || '') : ''
    const name  = `${first} ${last}`.trim()
    if (!name) continue

    const email     = COL.email >= 0 ? (cells[COL.email] || '').toLowerCase().trim() : ''
    const company   = COL.co  >= 0 ? (cells[COL.co]  || '').trim() : ''
    const role      = COL.pos >= 0 ? (cells[COL.pos] || '').trim() : ''
    const rawDate   = COL.date >= 0 ? (cells[COL.date] || '').trim() : ''
    const lastContact = parseLiDate(rawDate) || APP_TODAY.toISOString().split('T')[0]

    rows.push({ name, email, company, role, lastContact, rawDate })
  }

  if (rows.length === 0) {
    return { rows: [], error: 'No contacts found. The file may be empty or formatted differently than expected.' }
  }
  return { rows, error: null }
}

// ══════════════════════════════════════════════════════════════════════════════
// IMPORT PAGE
// ══════════════════════════════════════════════════════════════════════════════
function ImportPage({ contacts, onImport, onClearAll }) {
  const [stage, setStage]             = useState('idle')   // 'idle' | 'preview' | 'done'
  const [dragActive, setDragActive]   = useState(false)
  const [rows, setRows]               = useState([])
  const [parseError, setParseError]   = useState(null)
  const [doneCount, setDoneCount]     = useState(0)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileInputRef                  = useRef(null)

  // Classify parsed rows against existing contacts
  const classified = rows.map(r => {
    const dup = contacts.some(c =>
      (r.email && c.email && r.email === c.email.toLowerCase().trim()) ||
      r.name.toLowerCase() === c.name.toLowerCase()
    )
    return { ...r, dup }
  })
  const newRows  = classified.filter(r => !r.dup)
  const dupRows  = classified.filter(r =>  r.dup)

  const processFile = (file) => {
    setParseError(null)
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setParseError('Please upload a .csv file. Export your connections from LinkedIn Settings → Data Privacy → Get a copy of your data.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const { rows: parsed, error } = parseLinkedInCSV(e.target.result)
      if (error) { setParseError(error); return }
      setRows(parsed)
      setStage('preview')
    }
    reader.onerror = () => setParseError('Could not read the file. Please try again.')
    reader.readAsText(file)
  }

  const handleDrop = (e) => {
    e.preventDefault(); setDragActive(false)
    processFile(e.dataTransfer.files[0])
  }
  const handleFileInput = (e) => processFile(e.target.files[0])

  const handleConfirm = () => {
    const toAdd = newRows.map((r, i) => {
      const words = r.name.trim().split(/\s+/)
      const initials = words.map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
      return {
        id: Date.now() + i,
        name: r.name,
        role: r.role || 'LinkedIn Connection',
        company: r.company || '',
        initials,
        email: r.email || '',
        location: '',
        lastContact: r.lastContact,
        meetings: [],
        interactions: [{ date: r.lastContact, type: 'linkedin', note: 'Connected on LinkedIn' }],
        sharedInterests: [],
        importantDates: {},
        importance: 5,
        notes: `Imported from LinkedIn.${r.rawDate ? ' Connected on ' + r.rawDate + '.' : ''}`,
        tags: ['linkedin-import'],
        connections: [],
        upcomingMeeting: null,
        drafts: [],
        warmth: 50,
      }
    })
    onImport(toAdd)
    setDoneCount(toAdd.length)
    setStage('done')
  }

  const reset = () => {
    setStage('idle'); setRows([]); setParseError(null); setDoneCount(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Security badges ──────────────────────────────────────────────────────
  const BADGES = [
    { icon: '🔒', label: 'Local processing only',   sub: 'All parsing runs in your browser tab' },
    { icon: '🚫', label: 'No server upload',         sub: 'Your CSV never touches any server' },
    { icon: '🛡️', label: 'You control your data',   sub: 'Delete any contact at any time' },
  ]

  // ── Done screen ──────────────────────────────────────────────────────────
  if (stage === 'done') {
    return (
      <div className="h-full overflow-y-auto p-8 flex flex-col items-center justify-center" style={{ background: '#08172a' }}>
        <div className="w-full max-w-lg text-center">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: 'rgba(34,197,94,0.15)', border: '2px solid rgba(34,197,94,0.4)' }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="text-white text-2xl font-bold mb-2">Import complete</h2>
          <p className="text-gray-400 text-base mb-1">
            <span className="text-green-400 font-semibold text-xl">{doneCount}</span> contact{doneCount !== 1 ? 's' : ''} added to Conecta
          </p>
          <p className="text-gray-600 text-sm mb-8">
            Each imported contact starts with a warmth score of 50. Interact with them to build warmth over time.
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => {}} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors">
              View in People
            </button>
            <button onClick={reset} className="px-5 py-2.5 rounded-lg bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
              Import more
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Preview screen ───────────────────────────────────────────────────────
  if (stage === 'preview') {
    return (
      <div className="h-full overflow-y-auto" style={{ background: '#08172a' }}>
        <div className="max-w-4xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <button onClick={reset}
              className="text-gray-500 hover:text-gray-300 transition-colors text-sm flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </button>
            <span className="text-gray-600">/</span>
            <h1 className="text-white font-semibold">Review Import</h1>
          </div>

          {/* Summary bar */}
          <div className="rounded-xl p-4 mb-5 flex items-center gap-6"
            style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center">
                <IcoCheck size={14} />
              </div>
              <div>
                <div className="text-green-400 font-bold text-lg leading-none">{newRows.length}</div>
                <div className="text-gray-500 text-xs mt-0.5">new contact{newRows.length !== 1 ? 's' : ''}</div>
              </div>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"><path d="M12 8v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
              </div>
              <div>
                <div className="text-amber-400 font-bold text-lg leading-none">{dupRows.length}</div>
                <div className="text-gray-500 text-xs mt-0.5">already in Conecta</div>
              </div>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-gray-500 text-sm">
              {classified.length} total rows parsed from CSV
            </div>
            <div className="ml-auto flex gap-3">
              <button onClick={reset}
                className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={newRows.length === 0}
                className="px-5 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{
                  background: newRows.length > 0 ? '#2563eb' : '#1e3a5f',
                  color: newRows.length > 0 ? '#fff' : '#4b6a8a',
                  cursor: newRows.length > 0 ? 'pointer' : 'not-allowed',
                }}>
                Add {newRows.length} contact{newRows.length !== 1 ? 's' : ''}
              </button>
            </div>
          </div>

          {newRows.length === 0 && (
            <div className="rounded-xl p-5 mb-5 flex items-center gap-3"
              style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
              <span className="text-2xl">ℹ️</span>
              <div>
                <div className="text-amber-300 font-medium text-sm">All contacts already exist</div>
                <div className="text-gray-500 text-xs mt-0.5">Every person in this CSV is already in your Conecta network.</div>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#0a1c30', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th className="text-left text-gray-500 text-xs font-semibold uppercase tracking-wide px-4 py-3">Name</th>
                  <th className="text-left text-gray-500 text-xs font-semibold uppercase tracking-wide px-4 py-3">Position</th>
                  <th className="text-left text-gray-500 text-xs font-semibold uppercase tracking-wide px-4 py-3">Company</th>
                  <th className="text-left text-gray-500 text-xs font-semibold uppercase tracking-wide px-4 py-3">Connected On</th>
                  <th className="text-left text-gray-500 text-xs font-semibold uppercase tracking-wide px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {classified.map((r, i) => (
                  <tr key={i}
                    className="transition-colors hover:bg-white/[0.03]"
                    style={{
                      background: r.dup ? 'rgba(107,114,128,0.04)' : 'transparent',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      opacity: r.dup ? 0.6 : 1,
                    }}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{
                            background: r.dup ? '#1f2937' : '#1e3a5f',
                            border: `1px solid ${r.dup ? '#374151' : '#2563eb'}`,
                            color: r.dup ? '#9ca3af' : '#93c5fd',
                          }}>
                          {r.name.split(' ').map(w => w[0]).filter(Boolean).slice(0,2).join('').toUpperCase()}
                        </div>
                        <div>
                          <div className={`font-medium ${r.dup ? 'text-gray-500' : 'text-white'}`}>{r.name}</div>
                          {r.email && <div className="text-gray-600 text-xs truncate max-w-[180px]">{r.email}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-gray-400 max-w-[160px]">
                      <div className="truncate">{r.role || <span className="text-gray-700">—</span>}</div>
                    </td>
                    <td className="px-4 py-2.5 text-gray-400 max-w-[140px]">
                      <div className="truncate">{r.company || <span className="text-gray-700">—</span>}</div>
                    </td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs whitespace-nowrap">
                      {r.rawDate || r.lastContact}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.dup
                        ? <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-500 border border-gray-700">Already added</span>
                        : <span className="text-xs px-2 py-0.5 rounded-full bg-green-900/40 text-green-400 border border-green-800/50">New</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom action bar (sticky feel) */}
          <div className="flex justify-end gap-3 mt-5 pb-4">
            <button onClick={reset}
              className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={newRows.length === 0}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold transition-all"
              style={{
                background: newRows.length > 0 ? '#2563eb' : '#1e3a5f',
                color: newRows.length > 0 ? '#fff' : '#4b6a8a',
                cursor: newRows.length > 0 ? 'pointer' : 'not-allowed',
              }}>
              Confirm — add {newRows.length} contact{newRows.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Idle / upload screen ─────────────────────────────────────────────────
  return (
    <div className="h-full overflow-y-auto" style={{ background: '#08172a' }}>
      <div className="max-w-2xl mx-auto p-6">

        {/* Page header */}
        <div className="mb-7">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.35)' }}>
              <IcoShield size={18} />
            </div>
            <h1 className="text-white text-xl font-bold">Import LinkedIn Connections</h1>
          </div>
          <p className="text-gray-400 text-sm leading-relaxed">
            Bring your LinkedIn network into Conecta in seconds. Export your connections CSV from LinkedIn and drop it here.
          </p>
        </div>

        {/* ── Security notice card ─────────────────────────────────── */}
        <div className="rounded-2xl p-5 mb-6"
          style={{ background: 'rgba(34,197,94,0.06)', border: '1.5px solid rgba(34,197,94,0.25)' }}>
          <div className="flex items-start gap-4 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: 'rgba(34,197,94,0.18)', border: '1px solid rgba(34,197,94,0.4)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="rgba(34,197,94,0.25)" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="9 12 11 14 15 10" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <div className="text-green-400 font-semibold text-base mb-1">Your data never leaves your device</div>
              <p className="text-gray-400 text-sm leading-relaxed">
                LinkedIn connections are processed entirely in your browser. Nothing is uploaded to any server.
                Your CSV is read locally by JavaScript, parsed in memory, and then discarded — Conecta never sees the raw file.
              </p>
            </div>
          </div>

          {/* Security badges */}
          <div className="grid grid-cols-3 gap-3 mt-1">
            {BADGES.map(({ icon, label, sub }) => (
              <div key={label} className="rounded-xl p-3 flex flex-col gap-1"
                style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.18)' }}>
                <div className="flex items-center gap-2">
                  <span className="text-base leading-none">{icon}</span>
                  <span className="text-green-300 text-xs font-semibold leading-tight">{label}</span>
                </div>
                <p className="text-gray-500 text-xs leading-snug pl-6">{sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── How to export ────────────────────────────────────────── */}
        <div className="rounded-xl p-4 mb-6"
          style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-3">How to export from LinkedIn</div>
          <ol className="space-y-2">
            {[
              'Go to LinkedIn → Me → Settings & Privacy',
              'Click "Data Privacy" → "Get a copy of your data"',
              'Select "Connections" and request the archive',
              'Download the email → open the zip → find Connections.csv',
              'Drop that file in the upload area below',
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                  style={{ background: '#1e3a5f', color: '#60a5fa', border: '1px solid #2563eb' }}>
                  {i + 1}
                </span>
                <span className="text-gray-400 text-sm">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* ── Drop zone ────────────────────────────────────────────── */}
        <div
          onDragOver={e => { e.preventDefault(); setDragActive(true) }}
          onDragEnter={() => setDragActive(true)}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200"
          style={{
            minHeight: 180,
            border: dragActive
              ? '2px solid #2563eb'
              : parseError
              ? '2px solid rgba(239,68,68,0.5)'
              : '2px dashed rgba(59,130,246,0.3)',
            background: dragActive
              ? 'rgba(37,99,235,0.08)'
              : parseError
              ? 'rgba(239,68,68,0.05)'
              : 'rgba(59,130,246,0.04)',
          }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileInput}
          />

          <div className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all"
            style={{
              background: dragActive ? 'rgba(37,99,235,0.2)' : 'rgba(59,130,246,0.1)',
              border: `1px solid ${dragActive ? '#2563eb' : 'rgba(59,130,246,0.25)'}`,
              color: dragActive ? '#60a5fa' : '#3b82f6',
            }}>
            <IcoUpload size={26} />
          </div>

          <div className="text-center">
            <div className="text-white font-semibold text-base mb-1">
              {dragActive ? 'Drop your CSV here' : 'Drop Connections.csv here'}
            </div>
            <div className="text-gray-500 text-sm">
              or <span className="text-blue-400 underline underline-offset-2">click to browse</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span className="text-gray-600 text-xs">.csv only · LinkedIn Connections export</span>
          </div>
        </div>

        {/* Error message */}
        {parseError && (
          <div className="mt-4 rounded-xl p-4 flex items-start gap-3"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" className="flex-shrink-0 mt-0.5">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <div>
              <div className="text-red-400 font-medium text-sm mb-0.5">Could not parse file</div>
              <div className="text-gray-500 text-xs leading-relaxed">{parseError}</div>
            </div>
          </div>
        )}

        {/* Privacy footnote */}
        <p className="text-center text-gray-700 text-xs mt-6 leading-relaxed">
          Conecta is fully client-side. This page has no backend. Your connections file is
          never transmitted, stored, or logged anywhere outside your browser.
        </p>

        {/* Clear all contacts */}
        {contacts.length > 0 && (
          <div className="mt-8 rounded-xl p-4" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-red-400 text-sm font-semibold">Danger Zone</div>
                <div className="text-gray-500 text-xs mt-0.5">Permanently delete all {contacts.length} contacts from Conecta.</div>
              </div>
              {!confirmClear
                ? <button onClick={() => setConfirmClear(true)}
                    className="px-4 py-2 rounded-lg bg-red-900/40 text-red-400 text-xs font-medium hover:bg-red-900/60 border border-red-800/50 transition-colors">
                    Clear all contacts
                  </button>
                : <div className="flex items-center gap-2">
                    <span className="text-red-300 text-xs">This will delete all {contacts.length} contacts. This cannot be undone.</span>
                    <button onClick={() => { onClearAll?.(); setConfirmClear(false) }}
                      className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-600 transition-colors">
                      Delete all
                    </button>
                    <button onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-gray-300 text-xs hover:bg-white/20 transition-colors">
                      Cancel
                    </button>
                  </div>
              }
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ADD CONTACT PAGE
// ══════════════════════════════════════════════════════════════════════════════
function AddContactPage({ onAdd, onNav }) {
  const EMPTY = {
    name: '', role: '', company: '', email: '', phone: '',
    school: '', industry: '', location: '', notes: '',
    sharedInterests: '', birthday: '', workAnniversary: '',
    vip: false, tags: '', importance: 5,
  }
  const [form, setForm] = useState(EMPTY)
  const [saved, setSaved] = useState(false)

  const inp = 'w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-blue-500'
  const lbl = 'text-gray-400 text-xs font-medium mb-1 block'

  const handleSave = () => {
    if (!form.name.trim()) return
    const words = form.name.trim().split(/\s+/)
    const initials = words.map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
    const contact = {
      id: Date.now(),
      name: form.name.trim(),
      role: form.role.trim() || 'Contact',
      company: form.company.trim() || '',
      initials,
      email: form.email.trim(),
      phone: form.phone.trim(),
      school: form.school.trim(),
      industry: form.industry.trim(),
      location: form.location.trim(),
      lastContact: APP_TODAY.toISOString().split('T')[0],
      meetings: [],
      interactions: [],
      sharedInterests: form.sharedInterests.split(',').map(s => s.trim()).filter(Boolean),
      importantDates: {
        ...(form.birthday       ? { birthday: form.birthday }             : {}),
        ...(form.workAnniversary ? { workAnniversary: form.workAnniversary } : {}),
      },
      importance: Number(form.importance) || 5,
      notes: form.notes.trim(),
      tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
      vip: form.vip,
      connections: [],
      upcomingMeeting: null,
      drafts: [],
    }
    contact.warmth = computeWarmth(contact)
    onAdd(contact)
    setSaved(true)
    setTimeout(() => { setSaved(false); setForm(EMPTY) }, 2000)
  }

  return (
    <div className="h-full overflow-y-auto" style={{ background: '#08172a' }}>
      <div className="max-w-xl mx-auto p-6">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-600/40 flex items-center justify-center flex-shrink-0">
              <IcoPlus size={18} />
            </div>
            <h1 className="text-white text-xl font-bold">Add Contact</h1>
          </div>
          <p className="text-gray-400 text-sm">Manually add a new contact to your network.</p>
        </div>

        {saved && (
          <div className="mb-4 rounded-xl p-3 flex items-center gap-2 bg-green-900/30 border border-green-700/40 text-green-300 text-sm">
            <IcoCheck size={16} /> Contact added successfully!
          </div>
        )}

        <div className="rounded-xl p-5 space-y-4" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['name',     'Full Name *',          'text'],
              ['role',     'Title / Role',          'text'],
              ['company',  'Company',               'text'],
              ['email',    'Email',                 'email'],
              ['phone',    'Phone',                 'tel'],
              ['school',   'School / MBA Program',  'text'],
              ['industry', 'Industry',              'text'],
              ['location', 'Location',              'text'],
            ].map(([field, label, type]) => (
              <div key={field}>
                <label className={lbl}>{label}</label>
                <input type={type} value={form[field]} placeholder={label}
                  onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                  className={inp} />
              </div>
            ))}
          </div>
          <div>
            <label className={lbl}>Shared Interests (comma-separated)</label>
            <input value={form.sharedInterests} placeholder="e.g. fintech, hiking, chess"
              onChange={e => setForm(f => ({ ...f, sharedInterests: e.target.value }))} className={inp} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Birthday (YYYY-MM-DD)</label>
              <input value={form.birthday} placeholder="1990-03-15"
                onChange={e => setForm(f => ({ ...f, birthday: e.target.value }))} className={inp} />
            </div>
            <div>
              <label className={lbl}>Work Anniversary (YYYY-MM-DD)</label>
              <input value={form.workAnniversary} placeholder="2022-01-15"
                onChange={e => setForm(f => ({ ...f, workAnniversary: e.target.value }))} className={inp} />
            </div>
          </div>
          <div>
            <label className={lbl}>Tags (comma-separated)</label>
            <input value={form.tags} placeholder="e.g. investor, mentor, connector"
              onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} className={inp} />
          </div>
          <div>
            <label className={lbl}>Notes</label>
            <textarea value={form.notes} rows={3} placeholder="Key context about this person…"
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className={inp + ' resize-none'} />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className={lbl}>Importance (1–10)</label>
              <div className="flex items-center gap-3">
                <input type="range" min="1" max="10" value={form.importance}
                  onChange={e => setForm(f => ({ ...f, importance: Number(e.target.value) }))}
                  className="flex-1 accent-blue-500" />
                <span className="text-white font-bold w-5 text-sm">{form.importance}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className={lbl + ' mb-0'}>VIP</label>
              <button onClick={() => setForm(f => ({ ...f, vip: !f.vip }))}
                className={`w-10 h-5 rounded-full transition-colors relative ${form.vip ? 'bg-amber-500' : 'bg-white/20'}`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.vip ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button onClick={handleSave}
            disabled={!form.name.trim()}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all ${form.name.trim() ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white/10 text-gray-600 cursor-not-allowed'}`}>
            Add to Network
          </button>
          <button onClick={() => setForm(EMPTY)}
            className="px-5 py-3 rounded-xl bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
            Reset
          </button>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// NOTES PAGE
// ══════════════════════════════════════════════════════════════════════════════
function NotesPage({ contacts, notes, onAddNote, onDeleteNote }) {
  const [search, setSearch]     = useState('')
  const [filterContact, setFilterContact] = useState('all')
  const [form, setForm]         = useState({ contactId: '', tags: '', body: '' })
  const [composing, setComposing] = useState(false)

  const contactMap = Object.fromEntries(contacts.map(c => [c.id, c]))

  const visible = notes
    .filter(n => !search ||
      n.body.toLowerCase().includes(search.toLowerCase()) ||
      n.tags.some(t => t.includes(search.toLowerCase())))
    .filter(n => filterContact === 'all' || String(n.contactId) === filterContact)
    .sort((a, b) => new Date(b.date) - new Date(a.date))

  const handleAdd = () => {
    if (!form.body.trim()) return
    onAddNote({
      id: `n${Date.now()}`,
      contactId: form.contactId ? Number(form.contactId) : null,
      date: APP_TODAY.toISOString().split('T')[0],
      tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
      body: form.body.trim(),
    })
    setForm({ contactId: '', tags: '', body: '' })
    setComposing(false)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: '#08172a' }}>
      {/* Header */}
      <div className="px-6 py-5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-white text-xl font-bold">Notes</h1>
          <button onClick={() => setComposing(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">
            <IcoPlus size={14} /> New Note
          </button>
        </div>
        <div className="flex gap-3">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search notes…"
            className="flex-1 bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-blue-500" />
          <select value={filterContact} onChange={e => setFilterContact(e.target.value)}
            className="bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500">
            <option value="all">All contacts</option>
            {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Compose area */}
      {composing && (
        <div className="px-6 py-4 flex-shrink-0" style={{ background: '#0d1f35', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-gray-500 text-xs mb-1">Attach to contact (optional)</div>
                <select value={form.contactId} onChange={e => setForm(f => ({ ...f, contactId: e.target.value }))}
                  className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500">
                  <option value="">— No contact —</option>
                  {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <div className="text-gray-500 text-xs mb-1">Tags (comma-separated)</div>
                <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                  placeholder="e.g. idea, follow-up, insight"
                  className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-blue-500" />
              </div>
            </div>
            <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
              placeholder="Write a note…" rows={4}
              className="w-full bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-blue-500 resize-none leading-relaxed" />
            <div className="flex gap-2">
              <button onClick={handleAdd} disabled={!form.body.trim()}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${form.body.trim() ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white/10 text-gray-600 cursor-not-allowed'}`}>
                Save Note
              </button>
              <button onClick={() => { setComposing(false); setForm({ contactId: '', tags: '', body: '' }) }}
                className="px-4 py-2 rounded-lg bg-white/10 text-gray-300 text-sm hover:bg-white/20 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {visible.length === 0 && (
          <div className="text-center py-20 text-gray-600">
            <div className="text-4xl mb-3">📝</div>
            <div className="text-lg font-medium">No notes yet</div>
            <div className="text-sm mt-1">Click "New Note" to capture an insight or interaction</div>
          </div>
        )}
        {visible.map(note => {
          const c = note.contactId ? contactMap[note.contactId] : null
          return (
            <div key={note.id} className="rounded-xl p-4 group relative"
              style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.07)' }}>
              {/* Delete */}
              <button onClick={() => onDeleteNote(note.id)}
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50">
                <IcoTrash size={13} />
              </button>
              <div className="flex items-start gap-3">
                {c && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 mt-0.5"
                    style={{ background: tm(c.warmth).fill, border: `1.5px solid ${tm(c.warmth).color}` }}>
                    {c.initials}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    {c && <span className="text-blue-400 text-xs font-medium">{c.name}</span>}
                    <span className="text-gray-600 text-xs">{fmtDate(note.date)}</span>
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{note.body}</p>
                  {note.tags.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {note.tags.map(t => (
                        <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-blue-900/30 text-blue-400 border border-blue-800/40">#{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// SETTINGS PAGE
// ══════════════════════════════════════════════════════════════════════════════
function SettingsPage({ contacts, onUpdateContact }) {
  const [googleAuth, setGoogleAuth]     = useState(null)   // { accessToken, email } — in memory only
  const [connecting, setConnecting]     = useState(false)
  const [syncing, setSyncing]           = useState(false)
  const [syncResults, setSyncResults]   = useState(null)
  const [connectError, setConnectError] = useState(null)
  const [syncError, setSyncError]       = useState(null)

  // ── Connect ────────────────────────────────────────────────────────────────
  const handleConnect = async () => {
    setConnecting(true)
    setConnectError(null)
    try {
      const accessToken = await initiateGoogleLogin()
      const email       = await fetchUserEmail(accessToken)
      setGoogleAuth({ accessToken, email })
      setSyncResults(null)
    } catch (err) {
      setConnectError(err.message)
    } finally {
      setConnecting(false)
    }
  }

  // ── Sync ───────────────────────────────────────────────────────────────────
  const handleSync = async () => {
    if (!googleAuth) return
    setSyncing(true)
    setSyncError(null)
    setSyncResults(null)

    try {
      const [emails, events, googleContacts] = await Promise.all([
        fetchRecentEmails(googleAuth.accessToken),
        fetchCalendarEvents(googleAuth.accessToken),
        fetchGoogleContacts(googleAuth.accessToken),
      ])

      // Build mutable working copies keyed by contact id so we can accumulate
      // multiple updates (email + calendar) before a single onUpdateContact call.
      const workingMap  = new Map(
        contacts.map(c => [c.id, {
          ...c,
          interactions: [...(c.interactions || [])],
          meetings:     [...(c.meetings     || [])],
        }])
      )
      // Index contacts by lower-case email for O(1) lookup
      const byEmail = new Map(
        contacts.filter(c => c.email).map(c => [c.email.toLowerCase(), c.id])
      )

      let emailsLogged  = 0
      let meetingsAdded = 0
      const changed     = new Set()

      // ── Gmail interactions ──────────────────────────────────────────────
      for (const em of emails) {
        const cid = byEmail.get(em.senderEmail)
        if (cid == null) continue
        const c = workingMap.get(cid)

        let dateStr
        try { dateStr = new Date(em.date).toISOString().split('T')[0] } catch { continue }

        const note    = em.subject || 'Email'
        const already = c.interactions.some(i => i.date === dateStr && i.type === 'email' && i.note === note)
        if (!already) {
          c.interactions.unshift({ date: dateStr, type: 'email', note })
          if (dateStr > (c.lastContact || '')) c.lastContact = dateStr
          emailsLogged++
          changed.add(cid)
        }
      }

      // ── Calendar meetings ───────────────────────────────────────────────
      for (const ev of events) {
        for (const attendee of ev.attendees) {
          const cid = byEmail.get(attendee.email)
          if (cid == null) continue
          const c = workingMap.get(cid)

          const dateStr = (ev.start || '').split('T')[0]
          if (!dateStr) continue

          const already = c.meetings.some(m => m.date === dateStr && m.topic === ev.title)
          if (!already) {
            c.meetings.unshift({ date: dateStr, type: '1:1', topic: ev.title, duration: 0 })
            if (dateStr > (c.lastContact || '')) c.lastContact = dateStr
            meetingsAdded++
            changed.add(cid)
          }
        }
      }

      // ── Google Contacts enrichment (fill blank fields) ──────────────────
      let enriched = 0
      for (const gc of googleContacts) {
        if (!gc.email) continue
        const cid = byEmail.get(gc.email)
        if (cid == null) continue
        const c = workingMap.get(cid)
        let dirty = false
        if (!c.company  && gc.company)  { c.company  = gc.company;  dirty = true }
        if (!c.role     && gc.jobTitle) { c.role     = gc.jobTitle; dirty = true }
        if (dirty) { enriched++; changed.add(cid) }
      }

      // ── Flush all changes to App state ─────────────────────────────────
      for (const cid of changed) {
        const c = workingMap.get(cid)
        onUpdateContact({ ...c, warmth: computeWarmth(c) })
      }

      setSyncResults({
        emails:   emailsLogged,
        meetings: meetingsAdded,
        contacts: changed.size,
        enriched,
      })
    } catch (err) {
      setSyncError(err.message)
    } finally {
      setSyncing(false)
    }
  }

  // ── Disconnect ─────────────────────────────────────────────────────────────
  const handleDisconnect = async () => {
    if (googleAuth) {
      await googleSignOut(googleAuth.accessToken)
    }
    setGoogleAuth(null)
    setSyncResults(null)
    setSyncError(null)
    setConnectError(null)
  }

  const isClientIdMissing = !import.meta.env.VITE_GOOGLE_CLIENT_ID

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-white text-xl font-bold mb-1">Settings</h1>
        <p className="text-gray-400 text-sm mb-8">Manage integrations and connected accounts</p>

        {/* ── Google Integration card ── */}
        <div className="rounded-2xl p-6" style={{ background: '#0d1f35', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(255,255,255,0.06)' }}>
              <IcoGoogle size={22} />
            </div>
            <div>
              <div className="text-white font-semibold">Google</div>
              <div className="text-gray-400 text-xs mt-0.5">Gmail · Calendar · Contacts</div>
            </div>
            {googleAuth && (
              <span className="ml-auto flex items-center gap-1.5 text-emerald-400 text-xs font-medium px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(52,211,153,0.12)' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                Connected
              </span>
            )}
          </div>

          {isClientIdMissing && (
            <div className="mb-4 px-4 py-3 rounded-xl text-amber-300 text-sm"
              style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }}>
              <span className="font-semibold">VITE_GOOGLE_CLIENT_ID not set.</span>{' '}
              Copy <code className="bg-black/30 px-1 rounded">.env.example</code> to{' '}
              <code className="bg-black/30 px-1 rounded">.env</code> and add your Google OAuth client ID.
            </div>
          )}

          {!googleAuth ? (
            <button
              onClick={handleConnect}
              disabled={connecting || isClientIdMissing}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: connecting || isClientIdMissing ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.1)',
                color: connecting || isClientIdMissing ? '#6b7280' : '#fff',
                cursor: connecting || isClientIdMissing ? 'not-allowed' : 'pointer',
              }}>
              <IcoGoogle size={16} />
              {connecting ? 'Opening sign-in…' : 'Connect Google'}
            </button>
          ) : (
            <div className="space-y-4">
              {/* Connected status */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.04)' }}>
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {googleAuth.email?.[0]?.toUpperCase() || 'G'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-white text-sm font-medium">Signed in</div>
                  <div className="text-gray-400 text-xs truncate">{googleAuth.email}</div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background: syncing ? 'rgba(37,99,235,0.4)' : '#2563eb',
                    color: '#fff',
                    cursor: syncing ? 'not-allowed' : 'pointer',
                  }}>
                  {syncing ? (
                    <>
                      <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                      </svg>
                      Syncing…
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                      </svg>
                      Sync Now
                    </>
                  )}
                </button>

                <button
                  onClick={handleDisconnect}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all text-gray-400 hover:text-white"
                  style={{ background: 'rgba(255,255,255,0.05)' }}>
                  Disconnect
                </button>
              </div>
            </div>
          )}

          {/* Connect error */}
          {connectError && (
            <div className="mt-4 px-4 py-3 rounded-xl text-red-300 text-sm"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              {connectError}
            </div>
          )}

          {/* Sync results */}
          {syncResults && !syncing && (
            <div className="mt-5 px-4 py-4 rounded-xl"
              style={{ background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.15)' }}>
              <div className="text-emerald-400 text-sm font-semibold mb-3">Sync complete</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Meetings imported', value: syncResults.meetings },
                  { label: 'Emails logged',     value: syncResults.emails   },
                  { label: 'Contacts updated',  value: syncResults.contacts },
                  { label: 'Profiles enriched', value: syncResults.enriched },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <div className="text-white text-2xl font-bold">{value}</div>
                    <div className="text-gray-400 text-xs mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sync error */}
          {syncError && (
            <div className="mt-4 px-4 py-3 rounded-xl text-red-300 text-sm"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              Sync failed: {syncError}
            </div>
          )}
        </div>

        {/* ── Privacy note ── */}
        <p className="mt-5 text-gray-600 text-xs text-center leading-relaxed">
          Access tokens are stored in memory only and never written to disk.
          Disconnecting revokes the token via Google's OAuth API.
        </p>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// APP
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage]         = useState('Dashboard')
  const [contacts, setContacts] = useState(CONTACTS)
  const [notes, setNotes]       = useState(INITIAL_NOTES)
  const [goals, setGoals]       = useState(INITIAL_GOALS)

  // useMemo: only recompute when contacts change
  const contactsWithWarmth = useMemo(() =>
    contacts.map(c => c.warmth !== undefined ? c : { ...c, warmth: computeWarmth(c) }),
    [contacts])

  const handleImport = useCallback((newContacts) => {
    setContacts(prev => [...prev, ...newContacts])
  }, [])

  const handleClearAll = useCallback(() => {
    setContacts([])
  }, [])

  const handleDeleteContact = useCallback((id) => {
    setContacts(prev => prev.filter(c => c.id !== id))
    setNotes(prev => prev.filter(n => n.contactId !== id))
  }, [])

  const handleUpdateContact = useCallback((updated) => {
    setContacts(prev => prev.map(c => c.id === updated.id ? updated : c))
  }, [])

  const handleAddContact = useCallback((contact) => {
    setContacts(prev => [...prev, contact])
  }, [])

  const handleAddNote = useCallback((note) => {
    setNotes(prev => [note, ...prev])
  }, [])

  const handleDeleteNote = useCallback((id) => {
    setNotes(prev => prev.filter(n => n.id !== id))
  }, [])

  const handleAddGoal = useCallback((g) => {
    setGoals(prev => [...prev, g])
  }, [])

  const handleUpdateGoal = useCallback((g) => {
    setGoals(prev => prev.map(x => x.id === g.id ? g : x))
  }, [])

  const handleDeleteGoal = useCallback((id) => {
    setGoals(prev => prev.filter(g => g.id !== id))
  }, [])

  const pages = {
    Dashboard:      <Dashboard contacts={contactsWithWarmth} />,
    Nudges:         <NudgesPage contacts={contactsWithWarmth} />,
    People:         <PeoplePage contacts={contactsWithWarmth} onDeleteContact={handleDeleteContact} onUpdateContact={handleUpdateContact} />,
    Network:        <NetworkGraph contacts={contactsWithWarmth} />,
    Intros:         <IntrosPage contacts={contactsWithWarmth} />,
    Meetings:       <MeetingsPage contacts={contactsWithWarmth} />,
    Notes:          <NotesPage contacts={contactsWithWarmth} notes={notes} onAddNote={handleAddNote} onDeleteNote={handleDeleteNote} />,
    Drafts:         <DraftsPage contacts={contactsWithWarmth} />,
    Goals:          <GoalsPage contacts={contactsWithWarmth} goals={goals} onAddGoal={handleAddGoal} onUpdateGoal={handleUpdateGoal} onDeleteGoal={handleDeleteGoal} />,
    'Add Contact':  <AddContactPage onAdd={handleAddContact} onNav={setPage} />,
    Import:         <ImportPage contacts={contactsWithWarmth} onImport={handleImport} onClearAll={handleClearAll} />,
    Settings:       <SettingsPage contacts={contactsWithWarmth} onUpdateContact={handleUpdateContact} />,
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#08172a', color: 'white' }}>
      <Sidebar page={page} onNav={setPage} />
      <main className="flex-1 overflow-hidden">
        {pages[page]}
      </main>
    </div>
  )
}
