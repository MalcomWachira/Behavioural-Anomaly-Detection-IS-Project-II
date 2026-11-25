<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { setAuth, BASE, HOME } from '../api'
const router = useRouter()
const stations = [{ pc: 'PC-150', aor: 'Nairobi West' }, { pc: 'PC-250', aor: 'Nairobi East' }, { pc: 'PC-305', aor: 'Eastlands' }]
const f = ref({ username: '', password: '', station: 0 }), show = ref(false), error = ref('')
async function login() {
  error.value = ''
  const st = stations[f.value.station]
  const r = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: f.value.username, password: f.value.password, hostPc: st.pc, originAor: st.aor }) })
  if (!r.ok) return (error.value = 'Invalid username or password')
  const d = await r.json()
  setAuth({ token: d.token, user: d.user, originAor: st.aor, hostPc: st.pc })
  router.push(HOME[d.user.role])
}
</script>
<template>
  <div style="min-height:100vh;background:#d9d9d9;display:grid;place-items:center">
    <form class="card" style="width:450px;padding:18px;display:flex;flex-direction:column;gap:8px" @submit.prevent="login">
      <b>Logistics Management System</b>
      <small style="color:var(--mute)">Behavioural Anomaly Detection</small>
      <h3 style="margin:14px 0 4px">Sign In</h3>
      <label><b style="font-size:12px">Email</b></label><input v-model="f.username" placeholder="Enter your email" />
      <label><b style="font-size:12px">Password</b></label>
      <div style="position:relative"><input v-model="f.password" :type="show ? 'text' : 'password'" placeholder="Enter password" style="width:100%" />
        <span style="position:absolute;right:10px;top:8px;cursor:pointer" @click="show = !show">👁</span></div>
      <label class="lbl">Workstation (demo)</label>
      <select v-model="f.station"><option v-for="(s, i) in stations" :key="i" :value="i">{{ s.pc }} · {{ s.aor }}</option></select>
      <button class="btn" style="margin-top:6px">Login</button>
      <small v-if="error" style="color:var(--red)">{{ error }}</small>
      <hr style="border:0;border-top:1px solid var(--line);width:100%" />
      <span class="lbl">
        <small>Demo: dispatcher@ / inventory@ / admin@demo.ke — Passw0rd!</small>
      </span>
      <span class="lbl">
        <small>AoR: Dispatcher-Nairobi West / Inventory Manager-Nairobi West </small>
      </span>
    </form>
  </div>
</template>
