import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import LoginView from '@/views/LoginView.vue'
import DashboardView from '@/views/DashboardView.vue'
import ProjectsView from '@/views/ProjectsView.vue'
import ProjectDetailView from '@/views/ProjectDetailView.vue'
import CalendarView from '@/views/CalendarView.vue'
import BirthdaysView from '@/views/BirthdaysView.vue'
import DriveLinksView from '@/views/DriveLinksView.vue'
import MembersView from '@/views/MembersView.vue'
import ReminderSettingsView from '@/views/ReminderSettingsView.vue'
import ProfileView from '@/views/ProfileView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
    { path: '/', name: 'dashboard', component: DashboardView },
    { path: '/proker', name: 'projects', component: ProjectsView },
    { path: '/proker/:id', name: 'project-detail', component: ProjectDetailView },
    { path: '/kalender', name: 'calendar', component: CalendarView },
    { path: '/ulang-tahun', name: 'birthdays', component: BirthdaysView },
    { path: '/dokumentasi', name: 'drive', component: DriveLinksView },
    { path: '/anggota', name: 'members', component: MembersView, meta: { admin: true } },
    { path: '/pengaturan', name: 'reminders', component: ReminderSettingsView, meta: { admin: true } },
    { path: '/profil', name: 'profile', component: ProfileView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    try {
      await auth.loadSession()
    } catch {
      // abaikan; dianggap belum login
    }
  }
  if (to.meta.public) {
    if (to.name === 'login' && auth.isAuthenticated) return { name: 'dashboard' }
    return true
  }
  if (!auth.isAuthenticated) return { name: 'login' }
  if (to.meta.admin && !auth.admin) return { name: 'dashboard' }
  return true
})

export default router
