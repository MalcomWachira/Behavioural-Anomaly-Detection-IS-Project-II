<!-- <script setup>
import { ref } from 'vue'
import { auth, api, BASE } from './api'
import Operations from './views/Operations.vue'
import AdminDashboard from './views/AdminDashboard.vue'

const stations = [
  { pc: 'PC-150', aor: 'Nairobi West' },
  { pc: 'PC-250', aor: 'Nairobi East' },
  { pc: 'PC-305', aor: 'Eastlands' },
]
const form = ref({ email: 'dispatcher@demo.ke', password: 'Passw0rd!', station: 0 })
const error = ref('')

async function login() {
  error.value = ''
  const st = stations[form.value.station]
  try {
    const r = await fetch(BASE + '/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.value.email, password: form.value.password, hostPc: st.pc, originAor: st.aor }),
    })
    if (!r.ok) throw new Error('Invalid credentials')
    const d = await r.json()
    Object.assign(auth, { token: d.token, user: d.user, originAor: st.aor, hostPc: st.pc })
  } catch (e) { error.value = e.message }
}
async function logout() { await api('/auth/logout', { method: 'POST' }).catch(() => {}); Object.assign(auth, { token: null, user: null }) }
</script>

<template>
  <div v-if="!auth.token" class="login card">
    <h2>Logistics Management System</h2>
    <input v-model="form.email" placeholder="Email" />
    <input v-model="form.password" type="password" placeholder="Password" />
    <label>Workstation
      <select v-model="form.station"><option v-for="(s, i) in stations" :key="i" :value="i">{{ s.pc }} — {{ s.aor }}</option></select>
    </label>
    <button @click="login">Sign in</button>
    <p class="err">{{ error }}</p>
    <small>Demo: dispatcher@ / inventory@ / admin@demo.ke — Passw0rd!</small>
  </div>
  <template v-else>
    <nav class="top">
      <b>Logistics</b>
      <span>{{ auth.user.name }} · {{ auth.user.role.replace('_', ' ') }} · AOR: {{ auth.user.aor }}</span>
      <button @click="logout">Sign out</button>
    </nav>
    <main>
      <AdminDashboard v-if="auth.user.role === 'Administrator'" />
      <Operations v-else />
    </main>
  </template>
</template>

<style>
body { font-family: system-ui, sans-serif; margin: 0; background: #f4f6f8; color: #1d2733 }
.card { background: #fff; border-radius: 10px; padding: 20px; box-shadow: 0 1px 4px #0002 }
.login { max-width: 340px; margin: 10vh auto; display: flex; flex-direction: column; gap: 10px }
input, select, button { padding: 8px 10px; border-radius: 6px; border: 1px solid #c5ccd3; font: inherit }
button { background: #1f5eff; color: #fff; border: 0; cursor: pointer }
button.ghost { background: #fff; color: #1d2733; border: 1px solid #c5ccd3 }
.err { color: #c62828; margin: 0 }
.top { display: flex; justify-content: space-between; align-items: center; gap: 16px; background: #14213d; color: #fff; padding: 10px 24px }
main { padding: 24px; max-width: 1100px; margin: 0 auto }
table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden }
th, td { text-align: left; padding: 9px 12px; border-bottom: 1px solid #e6eaee }
</style> -->

<script setup>
import AppDialog from './components/AppDialog.vue'
</script>
<template><RouterView /><AppDialog /></template>

