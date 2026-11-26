<!-- <script setup>
import { ref, computed, onMounted } from 'vue'
import { api, auth } from '../api'
import TopBar from '../components/TopBar.vue'
import { ask, notify } from '../dialog'

const items = ref([]), q = ref(''), page = ref(1), edits = ref({}), SIZE = 5
const load = async () => (items.value = await api('/inventory'))
onMounted(load)
const filtered = computed(() => items.value.filter((i) => i.item_name.toLowerCase().includes(q.value.toLowerCase())))
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / SIZE)))
const rows = computed(() => filtered.value.slice((page.value - 1) * SIZE, page.value * SIZE))
const save = (id) => api(`/inventory/${id}`, { method: 'PATCH', body: { stock_quantity: Number(edits.value[id]) } })
async function record(i) { if (i.item_id in edits.value) { await save(i.item_id); delete edits.value[i.item_id]; load() } }
async function recordAll() { for (const id of Object.keys(edits.value)) await save(id); edits.value = {}; load() }
async function add() {
  const name = prompt('Item name'); if (!name) return
  await api('/inventory', { method: 'POST', body: { item_name: name, stock_quantity: prompt('Stock quantity', '0') } }); load()
}
</script>
<template>
  <TopBar title="Inventory" />
  <div class="page">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:14px">
      <div><h3 style="margin:0">Main Table</h3><span class="lbl" style="text-transform:none">Inventory records · {{ auth.user.aor }}</span></div>
      <div style="display:flex;gap:8px"><button class="btn" @click="add">+ Add Record</button><button class="btn ghost" @click="recordAll">Update &amp; Record</button></div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--line)">
        <span class="lbl" style="text-transform:none">Showing {{ rows.length }} records</span><input v-model="q" placeholder="Search items..." @input="page = 1" />
      </div>
      <table>
        <tr><th>ITEM ID</th><th>ITEM NAME</th><th style="text-align:right">STOCK QTY</th><th style="text-align:right">ACTION RECORD</th></tr>
        <tr v-for="i in rows" :key="i.item_id">
          <td class="mono">ITM-{{ 200 + i.item_id }}</td><td>{{ i.item_name }}</td>
          <td style="text-align:right"><input v-if="i.item_id in edits" v-model="edits[i.item_id]" type="number" style="width:80px" /><b v-else>{{ i.stock_quantity }}</b></td>
          <td style="text-align:right"><button class="btn ghost sm" @click="edits[i.item_id] = i.stock_quantity">Update</button> <button class="btn sm" @click="record(i)">Record</button></td>
        </tr>
      </table>
      <div style="display:flex;justify-content:flex-end;gap:6px;padding:12px">
        <button class="btn ghost sm" :disabled="page === 1" @click="page--">←</button>
        <button v-for="p in pages" :key="p" class="btn sm" :class="{ ghost: p !== page }" @click="page = p">{{ p }}</button>
        <button class="btn ghost sm" :disabled="page === pages" @click="page++">→</button>
      </div>
    </div>
  </div>
</template> -->

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api, auth } from '../api'
import { ask, notify } from '../dialog'
import TopBar from '../components/TopBar.vue'
const items = ref([]), q = ref(''), page = ref(1), SIZE = 5
const load = async () => (items.value = await api('/inventory'))
onMounted(load)
const filtered = computed(() => items.value.filter((i) => i.item_name.toLowerCase().includes(q.value.toLowerCase())))
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / SIZE)))
const rows = computed(() => filtered.value.slice((page.value - 1) * SIZE, page.value * SIZE))
const patch = (i, body) => api(`/inventory/${i.item_id}`, { method: 'PATCH', body })

// Update = correct the item's details / set an exact count (e.g. after a stocktake)
async function update(i) {
  const r = await ask({ title: 'Update item', message: `ITM-${200 + i.item_id}`, confirmText: 'Save changes', fields: [
    { key: 'item_name', label: 'Item name', value: i.item_name },
    { key: 'stock_quantity', label: 'Stock quantity', type: 'number', value: i.stock_quantity }] })
  if (!r) return
  await patch(i, { item_name: r.item_name, stock_quantity: Number(r.stock_quantity) }); notify('Item updated'); load()
}
// Record = log a stock movement (goods received / issued) that adjusts the count
async function record(i) {
  const r = await ask({ title: 'Record stock movement', message: `${i.item_name} · current stock: ${i.stock_quantity}`, confirmText: 'Record', fields: [
    { key: 'type', label: 'Movement', type: 'select', options: ['Stock in', 'Stock out'], value: 'Stock in' },
    { key: 'amount', label: 'Quantity', type: 'number', value: 1 }] })
  if (!r) return
  const n = Number(r.amount)
  if (!(n > 0)) return notify('Enter a quantity above 0')
  const next = r.type === 'Stock in' ? i.stock_quantity + n : i.stock_quantity - n
  if (next < 0) return notify('Not enough stock for that movement')
  await patch(i, { item_name: i.item_name, stock_quantity: next }); notify(`${r.type}: ${n} recorded`); load()
}
async function add() {
  const r = await ask({ title: 'Add record', confirmText: 'Add item', fields: [
    { key: 'item_name', label: 'Item name' }, { key: 'stock_quantity', label: 'Opening stock', type: 'number', value: 0 }] })
  if (!r || !r.item_name) return
  await api('/inventory', { method: 'POST', body: r }); notify('Item added'); load()
}
</script>
<template>
  <TopBar title="Inventory" />
  <div class="page">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:14px">
      <div><h3 style="margin:0">Main Table</h3><span class="lbl" style="text-transform:none">Inventory records · {{ auth.user.aor }}</span></div>
      <button class="btn" @click="add">+ Add Record</button>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--line)">
        <span class="lbl" style="text-transform:none">Showing {{ rows.length }} of {{ filtered.length }} records</span><input v-model="q" placeholder="Search items..." @input="page = 1" />
      </div>
      <table>
        <tr><th>ITEM ID</th><th>ITEM NAME</th><th style="text-align:right">STOCK QTY</th><th style="text-align:right">ACTION RECORD</th></tr>
        <tr v-for="i in rows" :key="i.item_id">
          <td class="mono">ITM-{{ 200 + i.item_id }}</td><td>{{ i.item_name }}</td><td style="text-align:right"><b>{{ i.stock_quantity }}</b></td>
          <td style="text-align:right"><button class="btn ghost sm" @click="update(i)">Update</button> <button class="btn sm" @click="record(i)">Record</button></td>
        </tr>
      </table>
      <div style="display:flex;justify-content:flex-end;gap:6px;padding:12px">
        <button class="btn ghost sm" :disabled="page === 1" @click="page--">←</button>
        <button v-for="p in pages" :key="p" class="btn sm" :class="{ ghost: p !== page }" @click="page = p">{{ p }}</button>
        <button class="btn ghost sm" :disabled="page === pages" @click="page++">→</button>
      </div>
    </div>
  </div>
</template>
