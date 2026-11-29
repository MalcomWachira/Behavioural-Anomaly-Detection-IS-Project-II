import { createRouter, createWebHistory } from 'vue-router'
import { auth, HOME } from './api'
import LoginView from './views/LoginView.vue'
import CargoView from './views/CargoView.vue'
import InventoryView from './views/InventoryView.vue'
import AdminDashboard from './views/AdminDashboard.vue'
import ActivityView from './views/ActivityView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView },
    { path: '/cargo', component: CargoView, meta: { roles: ['Dispatcher', 'Inventory_Manager'] } },
    { path: '/inventory', component: InventoryView, meta: { roles: ['Inventory_Manager'] } },
    { path: '/admin/dashboard', component: AdminDashboard, meta: { roles: ['Administrator'] } },
    { path: '/admin/activity', component: ActivityView, meta: { roles: ['Administrator'] } },
    { path: '/:pathMatch(.*)*', redirect: '/login' },
  ],
})

router.beforeEach((to) => {
  if (to.path === '/login') return auth.token ? HOME[auth.user.role] : true
  if (!auth.token) return '/login'
  const roles = to.meta.roles
  if (roles && !roles.includes(auth.user.role)) return HOME[auth.user.role] // RBAC at the route level
})
export default router
