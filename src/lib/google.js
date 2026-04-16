// ══════════════════════════════════════════════════════════════════════════════
// Google OAuth + API helpers
// ══════════════════════════════════════════════════════════════════════════════
// Access tokens are held only in memory — never written to localStorage/cookies.
// ══════════════════════════════════════════════════════════════════════════════

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ')

// ── OAuth popup flow ──────────────────────────────────────────────────────────

/**
 * Opens a Google OAuth 2.0 popup and resolves with an access token.
 * Rejects with a descriptive Error on failure or cancellation.
 */
export function initiateGoogleLogin() {
  if (!CLIENT_ID) {
    return Promise.reject(
      new Error('VITE_GOOGLE_CLIENT_ID is not set. Add it to your .env file.')
    )
  }

  return new Promise((resolve, reject) => {
    const redirectUri = `${window.location.origin}/oauth-callback.html`

    const params = new URLSearchParams({
      client_id:     CLIENT_ID,
      redirect_uri:  redirectUri,
      response_type: 'token',
      scope:         SCOPES,
      prompt:        'select_account',
    })

    const url    = `https://accounts.google.com/o/oauth2/v2/auth?${params}`
    const popup  = window.open(url, 'google-oauth', 'width=520,height=660,left=200,top=80')

    if (!popup || popup.closed) {
      reject(new Error('Popup was blocked. Please allow popups for this site and try again.'))
      return
    }

    // Listen for the postMessage from oauth-callback.html
    function onMessage(event) {
      if (event.origin !== window.location.origin) return
      if (!event.data || event.data.type !== 'google-oauth') return

      cleanup()

      if (event.data.error) {
        reject(new Error(event.data.error))
      } else if (event.data.accessToken) {
        resolve(event.data.accessToken)
      } else {
        reject(new Error('Google sign-in did not return an access token.'))
      }
    }

    // Detect popup closed without completing auth
    const pollTimer = setInterval(() => {
      try {
        if (popup.closed) {
          cleanup()
          reject(new Error('Sign-in was cancelled.'))
        }
      } catch {
        // cross-origin access error during navigation — ignore
      }
    }, 500)

    function cleanup() {
      window.removeEventListener('message', onMessage)
      clearInterval(pollTimer)
    }

    window.addEventListener('message', onMessage)
  })
}

// ── User info ─────────────────────────────────────────────────────────────────

/**
 * Returns the authenticated user's email address.
 */
export async function fetchUserEmail(accessToken) {
  const res = await gFetch('https://www.googleapis.com/oauth2/v2/userinfo', accessToken)
  return res.email || ''
}

// ── Gmail ─────────────────────────────────────────────────────────────────────

/**
 * Returns up to 50 emails from the last 30 days.
 * Each item: { id, senderName, senderEmail, subject, date }
 */
export async function fetchRecentEmails(accessToken) {
  const since = new Date()
  since.setDate(since.getDate() - 30)
  const afterEpoch = Math.floor(since.getTime() / 1000)

  const list = await gFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=after:${afterEpoch}&maxResults=100`,
    accessToken
  )

  const messages = list.messages || []

  // Fetch metadata in parallel (capped at 50 to stay within rate limits)
  const details = await Promise.all(
    messages.slice(0, 50).map(({ id }) =>
      gFetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}` +
        `?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        accessToken
      ).catch(() => null)
    )
  )

  return details
    .filter(Boolean)
    .map(msg => {
      const hdrs      = msg.payload?.headers || []
      const getHeader = name => hdrs.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || ''
      const from      = getHeader('From')
      // Parse "Display Name <addr@example.com>" or bare address
      const match     = from.match(/^(.+?)\s*<(.+?)>$/)
      return {
        id:          msg.id,
        senderName:  match ? match[1].replace(/"/g, '').trim() : '',
        senderEmail: (match ? match[2] : from).trim().toLowerCase(),
        subject:     getHeader('Subject'),
        date:        getHeader('Date'),
      }
    })
    .filter(m => m.senderEmail)
}

// ── Google Calendar ───────────────────────────────────────────────────────────

/**
 * Returns events from the last 90 days (plus 30 days ahead for upcoming).
 * Each item: { id, title, start, end, description, attendees[] }
 * attendees: [{ name, email }]  (self excluded)
 */
export async function fetchCalendarEvents(accessToken) {
  const now     = new Date()
  const timeMin = new Date(now); timeMin.setDate(timeMin.getDate() - 90)
  const timeMax = new Date(now); timeMax.setDate(timeMax.getDate() + 30)

  const params = new URLSearchParams({
    timeMin:      timeMin.toISOString(),
    timeMax:      timeMax.toISOString(),
    maxResults:   '250',
    singleEvents: 'true',
    orderBy:      'startTime',
  })

  const data = await gFetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
    accessToken
  )

  return (data.items || []).map(event => ({
    id:          event.id,
    title:       event.summary || '(No title)',
    start:       event.start?.dateTime || event.start?.date || '',
    end:         event.end?.dateTime   || event.end?.date   || '',
    description: event.description || '',
    attendees:   (event.attendees || [])
      .filter(a => !a.self)
      .map(a => ({ name: a.displayName || '', email: (a.email || '').toLowerCase() }))
      .filter(a => a.email),
  }))
}

// ── Google Contacts (People API) ──────────────────────────────────────────────

/**
 * Returns up to 1 000 Google Contacts.
 * Each item: { name, email, company, jobTitle }
 */
export async function fetchGoogleContacts(accessToken) {
  const params = new URLSearchParams({
    personFields: 'names,emailAddresses,organizations',
    pageSize:     '1000',
  })

  const data = await gFetch(
    `https://people.googleapis.com/v1/people/me/connections?${params}`,
    accessToken
  )

  return (data.connections || [])
    .map(person => ({
      name:     person.names?.[0]?.displayName || '',
      email:    (person.emailAddresses?.[0]?.value || '').toLowerCase(),
      company:  person.organizations?.[0]?.name  || '',
      jobTitle: person.organizations?.[0]?.title || '',
    }))
    .filter(c => c.name || c.email)
}

// ── Sign out ──────────────────────────────────────────────────────────────────

/**
 * Revokes the token so Google invalidates it server-side.
 * Best-effort — never throws.
 */
export async function signOut(accessToken) {
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(accessToken)}`, {
      method: 'POST',
    })
  } catch {
    // Ignore network errors — token will expire naturally
  }
}

// ── Internal helpers ──────────────────────────────────────────────────────────

async function gFetch(url, accessToken) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    let msg = `Google API error ${res.status}`
    try {
      const body = await res.json()
      msg = body.error?.message || msg
    } catch { /* ignore */ }
    throw new Error(msg)
  }
  return res.json()
}
