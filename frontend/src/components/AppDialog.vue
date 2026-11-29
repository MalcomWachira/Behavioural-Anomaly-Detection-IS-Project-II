<script setup>
import { onMounted, onUnmounted } from 'vue'
import { dlg, close, toast } from '../dialog'
const onKey = (e) => { if (e.key === 'Escape' && dlg.open) close(null) }
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>
<template>
  <div v-if="dlg.open" class="ov" @click.self="close(null)">
    <form class="card dl" @submit.prevent="close({ ...dlg.values })">
      <h3 :style="{ color: dlg.danger ? 'var(--red)' : 'inherit' }">{{ dlg.title }}</h3>
      <p v-if="dlg.message" class="msg">{{ dlg.message }}</p>
      <label v-for="(f, idx) in dlg.fields" :key="f.key" class="fld">
        <span class="lbl">{{ f.label }}</span>
        <select v-if="f.type === 'select'" v-model="dlg.values[f.key]" :required="f.required"><option v-for="o in f.options" :key="o">{{ o }}</option></select>
        <input v-else v-model="dlg.values[f.key]" :type="f.type || 'text'" :required="f.required" :autofocus="idx === 0" />
      </label>
      <div class="acts">
        <button type="button" class="btn ghost" @click="close(null)">Cancel</button>
        <button class="btn" :style="dlg.danger ? 'background:var(--red);border-color:var(--red)' : ''">{{ dlg.confirmText }}</button>
      </div>
    </form>
  </div>
  <div v-if="toast.show" class="toast">{{ toast.msg }}</div>
</template>
<style scoped>
.ov { position: fixed; inset: 0; z-index: 100; background: #0008; display: grid; place-items: center }
.dl { width: min(380px, 92vw); padding: 18px; display: flex; flex-direction: column; gap: 10px }
.dl h3 { margin: 0 } .msg { margin: 0; color: var(--mute); font-size: 13px; line-height: 1.4 }
.fld { display: flex; flex-direction: column; gap: 4px } .acts { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px }
.toast { position: fixed; z-index: 110; right: 20px; bottom: 20px; background: var(--ink); color: #fff; padding: 10px 16px; border-radius: 6px; font-size: 13px }
</style>
    