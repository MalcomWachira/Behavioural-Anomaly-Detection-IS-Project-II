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



// import { reactive } from 'vue'

// export const BASE = 'http://localhost:3000'

// export const auth = reactive({
//   token: null,
//   user: null,
//   originAor: null,
//   hostPc: null
// })

// export async function api(endpoint, options = {}) {
//   const config = {
//     ...options,
//     headers: {
//       'Content-Type': 'application/json',
//       'Authorization': auth.token ? `Bearer ${auth.token}` : '',
//       'user-payload': JSON.stringify(auth.user),
//       ...options.headers
//     }
//   }
//   if (options.body) config.body = JSON.stringify(options.body)
//   const res = await fetch(`${BASE}${endpoint}`, config)
//   if (!res.ok) throw new Error(`API error: ${res.status}`)
//   return res.json()
// }


import { reactive } from 'vue'
export const BASE = import.meta.env.VITE_API ?? 'http://localhost:3000'
const empty = { token: null, user: null, originAor: null, hostPc: null }
// Persisted in sessionStorage so a page refresh on /cargo etc. keeps you signed in
export const auth = reactive(JSON.parse(sessionStorage.getItem('auth') || 'null') || { ...empty })
export const setAuth = (d) => { Object.assign(auth, d); sessionStorage.setItem('auth', JSON.stringify(d)) }
export const clearAuth = () => { Object.assign(auth, empty); sessionStorage.removeItem('auth') }
export const HOME = { Dispatcher: '/cargo', Inventory_Manager: '/inventory', Administrator: '/admin/dashboard' }

export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}`, 'x-origin-aor': auth.originAor || '' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (r.status === 401 && path !== '/auth/logout') { clearAuth(); location.href = '/login' }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.statusText)
  return r.json()
}
