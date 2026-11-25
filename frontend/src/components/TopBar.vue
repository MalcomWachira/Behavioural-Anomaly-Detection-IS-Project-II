<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { auth, api, clearAuth } from '../api'
defineProps({ title: String })
const router = useRouter()
const initials = computed(() => auth.user.name.split(' ').map((w) => w[0]).join('').slice(0, 2))
const links = computed(() => ({ Dispatcher: [['/cargo', 'Cargo Records']], Inventory_Manager: [['/inventory', 'Inventory'], ['/cargo', 'Cargo Records']] })[auth.user.role] || [])
async function logout() { await api('/auth/logout', { method: 'POST' }).catch(() => {}); clearAuth(); router.push('/login') }
</script>
<template>
  <header class="bar">
    <b>LMS · {{ title }}</b><span class="sep" />
    <span class="avatar">{{ initials }}</span><span>User: <b>{{ auth.user.name }}</b></span>
    <RouterLink v-for="l in links" :key="l[0]" :to="l[0]">{{ l[1] }}</RouterLink>
    <div class="chips">
      <span class="chip"><i>ROLE</i>{{ auth.user.role.replace('_', ' ') }}</span>
      <span class="chip"><i>CURRENT AOR</i>{{ auth.user.aor }}</span>
      <!-- <span class="chip"><i>WORKSTATION</i>{{ auth.hostPc }}</span> -->
      <button class="btn ghost sm" @click="logout">Sign out</button>
    </div>
  </header>
</template>
