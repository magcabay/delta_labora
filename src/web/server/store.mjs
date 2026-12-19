// Where the accounts are kept when the site is on a host without a lasting disk: one row per user, session and
// reset code in Postgres (DATABASE_URL). Only the rows that changed are written.
// Text, not jsonb: that refuses some characters a visitor can send, and one refused row would stop every save.
const TABLE = 'CREATE TABLE IF NOT EXISTS labora (key text PRIMARY KEY, value text NOT NULL)'

function rowsOf(db) {
  const rows = new Map()
  for (const user of db.users) rows.set('user:' + user.id, JSON.stringify(user))
  for (const kind of ['sessions', 'resets']) for (const [key, value] of Object.entries(db[kind])) rows.set(`${kind}:${key}`, JSON.stringify(value))
  return rows
}

/** @param {{ query: (text: string, values?: unknown[]) => Promise<{ rows: any[] }> }} pool */
export async function openStore(pool) {
  await pool.query(TABLE)
  const db = { users: [], sessions: {}, resets: {} }
  for (const { key, value } of (await pool.query('SELECT key, value FROM labora')).rows) {
    const at = key.indexOf(':'), kind = key.slice(0, at)
    if (kind === 'user') db.users.push(JSON.parse(value))
    else if (Object.hasOwn(db, kind)) db[kind][key.slice(at + 1)] = JSON.parse(value)
  }
  let written = rowsOf(db), queue = Promise.resolve()
  async function write() {
    const rows = rowsOf(db), changed = [...rows].filter(([key, value]) => written.get(key) !== value), gone = [...written.keys()].filter(key => !rows.has(key))
    if (changed.length) await pool.query('INSERT INTO labora (key, value) SELECT * FROM unnest($1::text[], $2::text[]) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [changed.map(([key]) => key), changed.map(([, value]) => value)])
    if (gone.length) await pool.query('DELETE FROM labora WHERE key = ANY($1::text[])', [gone])
    written = rows
  }
  return {
    db,
    /** Resolves when everything up to now is in the database. One write at a time, so an old copy never wins. */
    save() {
      const done = queue.then(write)
      queue = done.catch(() => {}) // The next save tries the same rows again.
      return done
    }
  }
}

/** Opens the database of the address. Hosted databases need TLS; a local one has none. */
export async function connect(url) {
  const { default: pg } = await import('pg')
  const local = ['localhost', '127.0.0.1'].includes(new URL(url).hostname)
  const pool = new pg.Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 15000, ...(local ? {} : { ssl: { rejectUnauthorized: true } }) })
  pool.on('error', error => console.error('[accounts] database', error.message)) // An idle connection that the host closes is opened again.
  return openStore(pool)
}
