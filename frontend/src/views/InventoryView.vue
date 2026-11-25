<script setup>
import { ref, computed, onMounted } from 'vue'
import { api, auth } from '../api'
import TopBar from '../components/TopBar.vue'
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
</template>
