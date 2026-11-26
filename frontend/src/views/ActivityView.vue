<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import TopBar from '../components/TopBar.vue'
const rows = ref([])
onMounted(async () => (rows.value = await api('/admin/actions')))
const ts = (d) => new Date(d).toLocaleString('sv').slice(0, 16)
const label = { ADJUST_AOR: 'Adjusted AOR', REVOKE_SESSION: 'Revoked session' }
</script>
<template>
  <TopBar title="Security" />
  <div class="page">
    <h3 style="margin:0">Admin Activity Log</h3>
    <div class="lbl" style="text-transform:none;margin:4px 0 14px">Every privileged change made from the security dashboard</div>
    <div class="card"><table>
      <tr><th>TIMESTAMP</th><th>ADMINISTRATOR</th><th>ACTION</th><th>TARGET USER</th><th>CHANGE</th><th>REASON</th></tr>
      <tr v-for="r in rows" :key="r.log_id">
        <td class="mono">{{ ts(r.timestamp) }}</td><td>{{ r.admin?.full_name }}</td><td><b>{{ label[r.action] || r.action }}</b></td>
        <td>{{ r.target_label }}</td><td class="mono">{{ r.old_value }} → {{ r.new_value }}</td><td>{{ r.reason }}</td>
      </tr>
      <tr v-if="!rows.length"><td colspan="6" style="text-align:center;color:var(--mute)">No admin actions recorded yet</td></tr>
    </table></div>
  </div>
</template>
