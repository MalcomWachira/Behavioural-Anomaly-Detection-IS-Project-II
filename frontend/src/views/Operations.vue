<script setup>
// Operational screens: intentionally NO risk scores or security warnings (wireframe 1).
import { ref, onMounted } from 'vue'
import { api, auth } from '../api'

const isDispatcher = auth.user.role === 'Dispatcher'
const tab = ref(isDispatcher ? 'cargo' : 'inventory')
const cargo = ref([]), stock = ref([])
const trip = ref({ cargo_description: '', origin_aor: auth.user.aor, destination_aor: 'Nairobi East' })

const loadCargo = async () => (cargo.value = await api('/records/cargo'))
const loadStock = async () => (stock.value = await api('/inventory'))
onMounted(() => (isDispatcher ? loadCargo() : loadStock()))

async function schedule() { await api('/records/trips', { method: 'POST', body: trip.value }); trip.value.cargo_description = ''; loadCargo() }
async function setStatus(t, status) { await api(`/records/trips/${t.trip_id}/status`, { method: 'PATCH', body: { status } }); loadCargo() }
async function saveStock(i) { await api(`/inventory/${i.item_id}`, { method: 'PATCH', body: { stock_quantity: Number(i.stock_quantity) } }); loadStock() }
function open(t) { tab.value = t; t === 'cargo' ? loadCargo() : loadStock() }
</script>

<template>
  <div style="display:flex;gap:8px;margin-bottom:14px">
    <button :class="{ ghost: tab !== 'cargo' }" @click="open('cargo')">Cargo Records</button>
    <button v-if="!isDispatcher" :class="{ ghost: tab !== 'inventory' }" @click="open('inventory')">Stock Levels</button>
  </div>

  <section v-if="tab === 'cargo'">
    <div v-if="isDispatcher" class="card" style="display:flex;gap:8px;margin-bottom:14px">
      <input v-model="trip.cargo_description" placeholder="Cargo description" style="flex:1" />
      <input v-model="trip.origin_aor" placeholder="Origin" />
      <input v-model="trip.destination_aor" placeholder="Destination" />
      <button @click="schedule">Schedule trip</button>
    </div>
    <table>
      <tr><th>Trip</th><th>Cargo</th><th>Origin</th><th>Destination</th><th>Status</th></tr>
      <tr v-for="t in cargo" :key="t.trip_id">
        <td>#{{ t.trip_id }}</td><td>{{ t.cargo_description }}</td><td>{{ t.origin_aor }}</td><td>{{ t.destination_aor }}</td>
        <td>
          <select v-if="isDispatcher" :value="t.status" @change="setStatus(t, $event.target.value)">
            <option>Scheduled</option><option>In Transit</option><option>Delivered</option>
          </select>
          <span v-else>{{ t.status }}</span>
        </td>
      </tr>
    </table>
  </section>

  <section v-else>
    <table>
      <tr><th>Item</th><th>Warehouse</th><th>Quantity</th><th></th></tr>
      <tr v-for="i in stock" :key="i.item_id">
        <td>{{ i.item_name }}</td><td>{{ i.warehouse_aor }}</td>
        <td><input v-model="i.stock_quantity" type="number" style="width:90px" /></td>
        <td><button @click="saveStock(i)">Update</button></td>
      </tr>
    </table>
  </section>
</template>
