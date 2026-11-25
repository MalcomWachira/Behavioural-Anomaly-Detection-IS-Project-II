<script setup>
import { ref, onMounted } from 'vue'
import { api, auth } from '../api'
import TopBar from '../components/TopBar.vue'
const isDispatcher = auth.user.role === 'Dispatcher'
const cargo = ref([]), trip = ref({ cargo_description: '', origin_aor: auth.user.aor, destination_aor: 'Nairobi East' })
const load = async () => (cargo.value = await api('/records/cargo'))
onMounted(load)
async function schedule() { await api('/records/trips', { method: 'POST', body: trip.value }); trip.value.cargo_description = ''; load() }
async function setStatus(t, status) { await api(`/records/trips/${t.trip_id}/status`, { method: 'PATCH', body: { status } }); load() }
</script>
<template>
  <TopBar title="Cargo" />
  <div class="page">
    <h3 style="margin:0 0 14px">Cargo Records</h3>
    <div v-if="isDispatcher" class="card" style="display:flex;gap:8px;padding:12px;margin-bottom:14px">
      <input v-model="trip.cargo_description" placeholder="Cargo description" style="flex:1" />
      <input v-model="trip.origin_aor" placeholder="Origin" /><input v-model="trip.destination_aor" placeholder="Destination" />
      <button class="btn" @click="schedule">Schedule Trip</button>
    </div>
    <div class="card"><table>
      <tr><th>TRIP ID</th><th>CARGO</th><th>ORIGIN</th><th>DESTINATION</th><th>STATUS</th></tr>
      <tr v-for="t in cargo" :key="t.trip_id">
        <td class="mono">TRP-{{ 1000 + t.trip_id }}</td><td>{{ t.cargo_description }}</td><td>{{ t.origin_aor }}</td><td>{{ t.destination_aor }}</td>
        <td><select v-if="isDispatcher" :value="t.status" @change="setStatus(t, $event.target.value)"><option>Scheduled</option><option>In Transit</option><option>Delivered</option></select><span v-else>{{ t.status }}</span></td>
      </tr>
    </table></div>
  </div>
</template>
