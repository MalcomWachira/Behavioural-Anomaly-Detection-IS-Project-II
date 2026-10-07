// import { reactive } from 'vue'
// export const BASE = import.meta.env.VITE_API ?? 'http://localhost:3000'
// export const auth = reactive({ token: null, user: null, originAor: null, hostPc: null })

// export async function api(path, { method = 'GET', body } = {}) {
//   const r = await fetch(BASE + path, {
//     method,
//     headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}`, 'x-origin-aor': auth.originAor || '' },
//     body: body ? JSON.stringify(body) : undefined,
//   })
//   if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.statusText)
//   return r.json()
// }

import { reactive } from 'vue'

export const BASE = 'http://localhost:3000'

export const auth = reactive({
  token: null,
  user: null,
  originAor: null,
  hostPc: null
})

export async function api(endpoint, options = {}) {
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': auth.token ? `Bearer ${auth.token}` : '',
      'user-payload': JSON.stringify(auth.user),
      ...options.headers
    }
  }
  if (options.body) config.body = JSON.stringify(options.body)
  const res = await fetch(`${BASE}${endpoint}`, config)
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}
