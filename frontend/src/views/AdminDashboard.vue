<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { io } from 'socket.io-client'
import { api, BASE } from '../api'

const alerts = ref([]), summary = ref({ active_sessions: 0, flagged: 0, high: 0 })
const selected = ref(null), connected = ref(false)
let socket, timer

const refreshSummary = async () => (summary.value = await api('/admin/summary'))
async function load() { alerts.value = await api('/admin/alerts'); await refreshSummary() }

onMounted(async () => {
  await load()
  socket = io(BASE)
  socket.on('connect', () => (connected.value = true))
  socket.on('disconnect', () => (connected.value = false))
  socket.on('anomalyAlert', (a) => { // live push: replace existing row for the same session
    alerts.value = [a, ...alerts.value.filter((x) => x.session_id !== a.session_id)]
    refreshSummary()
  })
  timer = setInterval(refreshSummary, 30000)
})
onUnmounted(() => { socket?.close(); clearInterval(timer) })

const fmt = (d) => new Date(d).toLocaleString()
const dismiss = (a) => { alerts.value = alerts.value.filter((x) => x !== a); selected.value = null }
async function adjustAor(a) {
  const aor = prompt(`New assigned AOR for ${a.full_name}:`, a.assigned_aor)
  if (aor) { await api(`/admin/users/${a.user_id}/aor`, { method: 'PATCH', body: { assigned_aor: aor } }); a.assigned_aor = aor }
}
async function exportAudit(a) {
  const logs = await api(`/admin/alerts/${a.session_id}/audit`)
  const url = URL.createObjectURL(new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: url, download: `audit-${a.session_id}.json` }).click()
}
</script>

<template>
  <div class="stats">
    <div class="card"><small>System status</small><b :style="{ color: connected ? '#2e7d32' : '#c62828' }">{{ connected ? '● Live' : '● Offline' }}</b></div>
    <div class="card"><small>Active sessions</small><b>{{ summary.active_sessions }}</b></div>
    <div class="card"><small>Flagged anomalies</small><b>{{ summary.flagged }}</b></div>
    <div class="card"><small>High-risk sessions</small><b style="color:#c62828">{{ summary.high }}</b></div>
  </div>

  <table>
    <tr><th>Timestamp</th><th>User ID</th><th>Role</th><th>Host PC</th><th>Risk score</th><th>Action</th></tr>
    <tr v-for="a in alerts" :key="a.session_id" class="row" @click="selected = a">
      <td>{{ fmt(a.timestamp) }}</td><td>{{ a.user_id.slice(0, 8) }}</td><td>{{ a.role.replace('_', ' ') }}</td><td>{{ a.host_pc }}</td>
      <td><span class="badge" :class="a.tier">{{ a.score.toFixed(1) }} · {{ a.tier }}</span></td>
      <td><button class="ghost" @click.stop="selected = a">Review</button></td>
    </tr>
    <tr v-if="!alerts.length"><td colspan="6" style="text-align:center;color:#7a8794">No flagged sessions</td></tr>
  </table>

  <div v-if="selected" class="overlay" @click.self="selected = null">
    <div class="card modal">
      <h3>Session detail — {{ selected.full_name }}</h3>
      <p><b>Request frequency:</b> {{ selected.request_frequency.toFixed(2) }} cargo requests/min</p>
      <p><b>Temporal window:</b> {{ selected.outside_hours ? 'Outside working hours' : 'Within working hours' }} ({{ fmt(selected.timestamp) }})</p>
      <p><b>AOR match:</b> {{ selected.outside_aor ? 'Mismatch' : 'Match' }} (Assigned: {{ selected.assigned_aor }}, Origin: {{ selected.host_pc }} / {{ selected.origin_aor }})</p>
      <p><b>Session duration:</b> {{ selected.duration }} min</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button @click="adjustAor(selected)">Adjust User Attributes / AOR</button>
        <button class="ghost" @click="dismiss(selected)">Dismiss Alert</button>
        <button class="ghost" @click="exportAudit(selected)">Export Audit Trail</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px }
.stats .card { display: flex; flex-direction: column; gap: 4px } .stats b { font-size: 1.5rem }
.row { cursor: pointer } .row:hover { background: #f0f4ff }
.badge { padding: 3px 9px; border-radius: 12px; font-weight: 600; font-size: .85rem }
.Low { background: #d7f5dd; color: #1b5e20 } .Medium { background: #fff1c2; color: #7a5b00 } .High { background: #ffd6d6; color: #b71c1c }
.overlay { position: fixed; inset: 0; background: #0006; display: grid; place-items: center }
.modal { width: min(560px, 92vw) }
</style>
