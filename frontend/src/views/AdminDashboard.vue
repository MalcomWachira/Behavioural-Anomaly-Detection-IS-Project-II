<!-- <script setup>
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
</style> -->

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { io } from 'socket.io-client'
import { api, BASE } from '../api'
import TopBar from '../components/TopBar.vue'
import { ask, notify } from '../dialog'

const alerts = ref([]), sum = ref({ active_sessions: 0, flagged: 0, high: 0 }), sel = ref(null), live = ref(false)
let socket, timer
const refreshSum = async () => (sum.value = await api('/admin/summary'))
onMounted(async () => {
  alerts.value = await api('/admin/alerts'); refreshSum()
  socket = io(BASE)
  socket.on('connect', () => (live.value = true)); socket.on('disconnect', () => (live.value = false))
  socket.on('anomalyAlert', (a) => { alerts.value = [a, ...alerts.value.filter((x) => x.session_id !== a.session_id)]; refreshSum() })
  timer = setInterval(refreshSum, 30000)
})
onUnmounted(() => { socket?.close(); clearInterval(timer) })

const ts = (d) => new Date(d).toLocaleString('sv').slice(0, 16)
const sid = (a) => 'SES-' + a.session_id.slice(0, 4).toUpperCase(), uid = (a) => 'USR-' + a.user_id.slice(0, 4).toUpperCase()
const clock = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const dismiss = (a) => { alerts.value = alerts.value.filter((x) => x !== a); sel.value = null }
const aor  = ['Nairobi West', 'Nairobi East', 'Nairobi Central', 'Eastlands']

// async function adjust(a) {
//   const aor = prompt(`New assigned AOR for ${a.full_name}:`, a.assigned_aor)
//   if (aor) { await api(`/admin/users/${a.user_id}/aor`, { method: 'PATCH', body: { assigned_aor: aor } }); a.assigned_aor = aor }
// }
async function adjust(a) {
  const options = aor.includes(a.assigned_aor) ? aor : [a.assigned_aor, ...AORS]
  const r = await ask({ title: 'Adjust user attributes', message: `${a.full_name} (${uid(a)}) · currently assigned to ${a.assigned_aor}`, confirmText: 'Save AOR',
    fields: [{ key: 'aor', label: 'Assigned AOR', type: 'select', options, value: a.assigned_aor }, { key: 'reason', label: 'Reason for change (logged)', required: true }] })
  if (!r || r.aor === a.assigned_aor) return
  await api(`/admin/users/${a.user_id}/aor`, { method: 'PATCH', body: { assigned_aor: r.aor, reason: r.reason } })
  a.assigned_aor = r.aor; notify('Assigned AOR updated')
}
async function revoke(a) {
  const r = await ask({ title: 'Revoke this session?', danger: true, confirmText: 'Revoke session',
    message: `${a.full_name} (${uid(a)}) on ${a.host_pc} will be signed out immediately and must log in again.`,
    fields: [{ key: 'reason', label: 'Reason for revoking (logged)', required: true }] })
  if (!r) return
  await api(`/admin/sessions/${a.session_id}/revoke`, { method: 'PATCH', body: { reason: r.reason } })
  a.session_active = false; notify('Session revoked')
}
// async function revoke(a) {
//   const reason = prompt(
//     `Revoke this session?\n\n${a.full_name} (${uid(a)}) on ${a.host_pc} will be signed out immediately and must log in again.\n\nReason for revoking (required):`
//   )
  
//   // If the user clicks "Cancel" (returns null) or leaves it blank
//   if (!reason || !reason.trim()) return

//   await api(`/admin/sessions/${a.session_id}/revoke`, { 
//     method: 'PATCH', 
//     body: { reason: reason.trim() } 
//   })
  
//   a.session_active = false
//   notify('Session revoked')
// }

async function exportAudit(a) {
  const logs = await api(`/admin/alerts/${a.session_id}/audit`)
  const url = URL.createObjectURL(new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: url, download: `audit-${sid(a)}.json` }).click()
}
</script>
<template>
  <TopBar title="Security" />
  <div class="page">
    <h2 style="margin:0">Security Dashboard</h2>
    <div class="lbl" style="text-transform:none;margin:4px 0 16px">Real-time anomaly detection feed · Auto-refreshed</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px">
      <div class="card" style="padding:14px"><div class="lbl">System status</div><b style="font-size:24px" :style="{ color: live ? 'var(--grn)' : 'var(--red)' }">● {{ live ? 'Active' : 'Offline' }}</b><div class="lbl" style="text-transform:none">{{ live ? 'All services nominal' : 'Live feed disconnected' }}</div></div>
      <div class="card" style="padding:14px"><div class="lbl">Total active sessions</div><b style="font-size:28px">{{ sum.active_sessions }}</b><div class="lbl" style="text-transform:none">Across all AOR zones</div></div>
      <div class="card" style="padding:14px"><div class="lbl">Total flagged anomalies</div><b style="font-size:28px">{{ sum.flagged }}</b><div class="lbl" style="text-transform:none">Medium + High tiers</div></div>
      <div class="card" style="padding:14px;background:var(--redbg);border-color:#f2c4c4"><div class="lbl">High-risk sessions</div><b style="font-size:28px;color:var(--red)">{{ sum.high }}</b><div class="lbl" style="text-transform:none">Top 0.5% of sessions</div></div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--line)">
        <span class="lbl" style="text-transform:none">{{ alerts.length }} flagged sessions</span>
        <span style="display:flex;gap:6px"><span class="pill Low">LOW · &lt;75</span><span class="pill Medium">MED · 75-92.4</span><span class="pill High">HIGH · ≥92.5</span></span>
      </div>
      <table>
        <tr><th>TIMESTAMP</th><th>USER ID</th><th>PERSONA ROLE</th><th>HOST PC</th><th>RISK SCORE</th><th style="text-align:right">ACTION</th></tr>
        <tr v-for="a in alerts" :key="a.session_id" :class="{ high: a.tier === 'High' }">
          <td class="mono">{{ ts(a.timestamp) }}</td><td class="mono"><b>{{ uid(a) }}</b></td><td>{{ a.role.replace('_', ' ') }}</td><td class="mono">{{ a.host_pc }}</td>
          <td><span class="pill" :class="a.tier">{{ a.score.toFixed(0) }} · {{ a.tier.toUpperCase() }}</span></td>
          <td style="text-align:right"><button class="btn ghost sm" @click="sel = a">View Details</button></td>
        </tr>
        <tr v-if="!alerts.length"><td colspan="6" style="text-align:center;color:var(--mute)">No flagged sessions</td></tr>
      </table>
    </div>
  </div>

  <div v-if="sel" style="position:fixed;inset:0;background:#0007;display:grid;place-items:center" @click.self="sel = null">
    <div class="card" style="width:min(500px,94vw);overflow:hidden">
      <div style="background:#1a1a1a;color:#fff;padding:12px 16px"><div class="lbl" style="color:#999">Dashboard · Session detail modal</div><span class="mono">{{ sid(sel) }} · <b>{{ uid(sel) }}</b></span></div>
      <div style="display:flex;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--line);font-size:12px">
        <div><div class="lbl">Role</div>{{ sel.role.replace('_', ' ') }}</div><div><div class="lbl">Host</div>{{ sel.host_pc }}</div>
        <div><div class="lbl">Timestamp</div>{{ ts(sel.timestamp) }}</div><div style="text-align:right"><div class="lbl">Risk score</div><b style="color:var(--red);font-size:16px">{{ sel.score.toFixed(0) }} / 100</b></div>
      </div>
      <div style="padding:14px 16px;display:flex;flex-direction:column;gap:8px">
        <div class="lbl">Independent variables</div>
        <div v-for="v in [
          { k: 'Request frequency', bad: sel.request_frequency > 5, t: sel.request_frequency > 5 ? 'High' : 'Normal', d: `${(sel.request_frequency).toFixed(0)} cargo req /  min` },
          { k: 'Temporal window', bad: sel.outside_hours, t: sel.outside_hours ? 'Outside Working Hours' : 'Within Working Hours', d: `${clock(sel.timestamp)} · Permitted window: 07:00–18:00 EAT` },
          { k: 'AOR match', bad: sel.outside_aor, t: sel.outside_aor ? 'Mismatch' : 'Match', d: `Assigned: ${sel.assigned_aor} · Origin: ${sel.host_pc} / ${sel.origin_aor}` }]"
          :key="v.k" style="display:grid;grid-template-columns:110px 1fr;gap:8px;padding:10px;border-radius:6px;border:1px solid"
          :style="v.bad ? 'background:var(--redbg);border-color:#f0b9b9' : 'background:#fafafa;border-color:var(--line)'">
          <span class="lbl">• {{ v.k }}</span><div><b :style="{ color: v.bad ? 'var(--red)' : 'inherit' }">{{ v.t }}</b><div class="mono" style="font-size:11px;color:var(--mute)">{{ v.d }}</div></div>
        </div>
        <div class="lbl">Computed risk breakdown</div>
        <div style="height:8px;border-radius:4px;background:#e8e8e8"><div style="height:100%;border-radius:4px;background:var(--red)" :style="{ width: sel.score + '%' }" /></div>
        <div class="mono" style="font-size:11px;text-align:center;color:var(--red)">Score: {{ sel.score.toFixed(0) }}</div>
      </div>
      <div style="display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line);flex-wrap:wrap">
        <button class="btn sm" @click="adjust(sel)">Adjust User AOR</button>
        <button class="btn sm" style="background:var(--red);border-color:var(--red)" :disabled="!sel.session_active" @click="revoke(sel)">{{ sel.session_active ? 'Revoke Session' : 'Session Revoked' }}</button>
        <button class="btn ghost sm" @click="dismiss(sel)">Dismiss Alert</button><button class="btn ghost sm" @click="exportAudit(sel)">Export Audit Trail</button>
      </div>
    </div>
  </div>
</template>
