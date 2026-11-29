<script setup lang="ts">
import { useAuth } from '~/features/auth/composables/useAuth'
import { useHydrated } from '~/composables/useHydrated'
import { extractAuthUserId } from '~~/shared/utils/auth'
import { useCategories } from '~/composables/useCategories'
import { useCartStore } from '~/features/cart/stores/cart'
import { useWishlistStore } from '~/features/wishlist/stores/wishlist'
import { useNotificationStore } from '~/features/notifications/stores/notifications'
import NotificationBell from '~/components/notifications/NotificationBell.vue'
import NavbarSearchBar from '~/components/navbar/NavbarSearchBar.vue'
import NavbarCartButton from '~/components/navbar/NavbarCartButton.vue'
import NavbarUserMenu from '~/components/navbar/NavbarUserMenu.vue'
import NavbarMobileDrawer from '~/components/navbar/NavbarMobileDrawer.vue'
import AppLogo from './AppLogo.vue'

const { user, profile, isAdmin, isLoggedIn, fetchProfile, signOut } = useAuth()
const cartStore = useCartStore()
const wishlistStore = useWishlistStore()
const notificationStore = useNotificationStore()
const { categories: dynamicCategories, fetchCategories } = useCategories()
const router = useRouter()
let route: ReturnType<typeof useRoute> | null = null
try {
  route = useRoute()
} catch {
  route = null
}
const showSubNav = computed(() => route?.path !== '/')

const isMobileMenuOpen = ref(false)
const searchQuery = ref('')
const isScrolled = ref(false)
const isHydrated = useHydrated()
const clientLoggedIn = computed(() => isHydrated.value && isLoggedIn.value)
const clientUser = computed(() => (isHydrated.value ? user.value : null))
const clientAdmin = computed(() => isHydrated.value && isAdmin.value)

const subNavCategories = computed(() => [
  { name: 'Semua Produk', path: '/katalog' },
  ...dynamicCategories.value.map((c) => ({ name: c.name, path: `/katalog?category=${c.slug}` })),
])

const displayName = computed(
  () => profile.value?.full_name || user.value?.email?.split('@')[0] || 'Pengguna',
)
const initial = computed(() => displayName.value.charAt(0).toUpperCase() || '?')
const effectiveAvatarUrl = computed(() => {
  if (profile.value?.avatar_url) return profile.value.avatar_url
  const meta = user.value?.user_metadata as Record<string, unknown> | undefined
  if (typeof meta?.avatar_url === 'string' && meta.avatar_url) return meta.avatar_url
  if (typeof meta?.picture === 'string' && meta.picture) return meta.picture
  return null
})

const handleSearch = () => {
  const q = searchQuery.value.trim()
  router.push(q ? { path: '/katalog', query: { q } } : '/katalog')
  isMobileMenuOpen.value = false
}

let isTicking = false

const handleScroll = () => {
  if (typeof window === 'undefined') return
  if (!isTicking) {
    window.requestAnimationFrame(() => {
      const currentY = window.scrollY
      // Hysteresis deadband:
      // Melipat saat scroll ke bawah melewati 80px
      // Membuka kembali HANYA saat kembali ke dekat puncak layar (<= 15px)
      // Jarak 65px mencegah osilasi loop getar (tinggi ribbon ~36px)
      if (currentY > 80 && !isScrolled.value) {
        isScrolled.value = true
      } else if (currentY <= 15 && isScrolled.value) {
        isScrolled.value = false
      }
      isTicking = false
    })
    isTicking = true
  }
}

onMounted(() => {
  fetchProfile().catch(() => {})
  fetchCategories().catch(() => {})
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onBeforeUnmount(() => {
  notificationStore.cleanupRealtimeListener()
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', handleScroll)
  }
})

watch(
  () => extractAuthUserId(user.value),
  (userId) => {
    if (userId) {
      notificationStore.fetchNotifications(true)
      notificationStore.setupRealtimeListener(userId)
    } else {
      notificationStore.cleanupRealtimeListener()
    }
  },
  { immediate: true },
)

const handleLogout = async () => {
  isMobileMenuOpen.value = false
  notificationStore.cleanupRealtimeListener()
  wishlistStore.resetOnLogout()
  cartStore.resetOnLogout()
  await signOut()
  router.push('/')
}
</script>

<template>
  <header class="w-full bg-brand-canvas sticky top-0 z-50 shadow-nav select-none">
    <!-- LAYER 1: Top Announcement Bar (Inverted Ink Strip) -->
    <div class="bg-brand-strip text-white py-1.5 border-b border-white/10 hidden sm:block">
      <div
        class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs"
      >
        <div class="flex items-center gap-2.5">
          <p class="tracking-wide m-0 text-[11px] sm:text-xs flex items-center gap-2.5">
            <span>Gratis Ongkir min. belanja Rp500.000</span>
            <span class="h-3 w-px bg-white/20" aria-hidden="true" />
            <span>Garansi Retur 7 Hari</span>
            <span class="h-3 w-px bg-white/20" aria-hidden="true" />
            <span>Koleksi Produk Original</span>
          </p>
        </div>
        <div class="hidden sm:flex items-center gap-4 text-white/70 text-[11px]">
          <NuxtLink to="/help" class="hover:text-white transition-colors no-underline">
            Pusat Bantuan
          </NuxtLink>
          <NuxtLink to="/tracking" class="hover:text-white transition-colors no-underline">
            Lacak Pesanan
          </NuxtLink>
          <span class="text-white/70">IDR (Rp)</span>
        </div>
      </div>
    </div>

    <!-- LAYER 2: Main E-Commerce Header Bar -->
    <div class="w-full bg-brand-canvas border-b border-brand-hair">
      <div
        class="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 min-h-[68px] py-2.5 flex items-center justify-between gap-2 sm:gap-6"
      >
        <!-- Brand Logo -->
        <NuxtLink
          to="/"
          class="flex items-center no-underline group shrink-0"
          aria-label="ShelfStack beranda"
        >
          <AppLogo size="md" />
        </NuxtLink>

        <!-- Center Search Bar -->
        <NavbarSearchBar v-model:search-query="searchQuery" @search="handleSearch" />

        <!-- Right Commerce Actions -->
        <div class="flex items-center gap-0.5 sm:gap-2 shrink-0">
          <!-- Notification Bell (available in mobile drawer below sm to keep 320px-375px navbar zero-overflow) -->
          <div v-if="clientLoggedIn && clientUser" class="hidden sm:block">
            <NotificationBell variant="light" />
          </div>

          <!-- Wishlist Icon Button -->
          <div class="hidden min-[360px]:block">
            <UiTooltip text="Wishlist" position="bottom" align="center">
              <NuxtLink
                to="/wishlist"
                class="group relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-brand-ink transition-transform no-underline cursor-pointer"
                :aria-label="
                  wishlistStore.totalItems > 0
                    ? `Wishlist ${wishlistStore.totalItems} item`
                    : 'Wishlist'
                "
              >
                <i
                  class="pi pi-heart text-base sm:text-lg text-brand-ink group-hover:scale-110 group-active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] origin-center"
                />
                <span
                  v-if="wishlistStore.totalItems > 0"
                  class="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-danger text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-brand-canvas tabular-nums shadow-xs leading-none group-hover:scale-110 transition-transform duration-200"
                  aria-hidden="true"
                >
                  {{ wishlistStore.totalItems > 99 ? '99+' : wishlistStore.totalItems }}
                </span>
              </NuxtLink>
            </UiTooltip>
          </div>

          <!-- Cart Icon Button -->
          <NavbarCartButton
            :total-items="cartStore.totalItems"
            :formatted-total-price="cartStore.formattedTotalPrice"
            @open="cartStore.openDrawer"
          />

          <!-- User Authentication Section -->
          <NavbarUserMenu
            :is-logged-in="clientLoggedIn"
            :has-user="Boolean(clientUser)"
            :user-email="clientUser?.email"
            :avatar-url="effectiveAvatarUrl"
            :is-admin="clientAdmin"
            :display-name="displayName"
            :initial="initial"
            @logout="handleLogout"
          />

          <!-- Mobile Hamburger Trigger -->
          <button
            type="button"
            class="md:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-brand-ink transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer active:scale-[0.96]"
            aria-label="Buka menu navigasi"
            :aria-expanded="isMobileMenuOpen"
            @click="isMobileMenuOpen = !isMobileMenuOpen"
          >
            <i
              :class="isMobileMenuOpen ? 'pi pi-times' : 'pi pi-bars'"
              class="text-base text-brand-ink"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- LAYER 3: Sub-Navigation Category Ribbon Bar (hanya untuk halaman sekunder agar beranda tetap bersih) -->
    <div
      v-if="showSubNav"
      class="w-full bg-brand-canvas-soft border-brand-hairsoft transition-[max-height,opacity,transform] duration-200 ease-out [scrollbar-width:none] overflow-hidden"
      :class="[
        isScrolled
          ? 'max-h-0 opacity-0 py-0 border-b-0 -translate-y-2 pointer-events-none'
          : 'max-h-14 opacity-100 py-2 border-b translate-y-0 overflow-x-auto',
      ]"
    >
      <div
        class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"
      >
        <nav
          class="flex items-center gap-1 sm:gap-2 whitespace-nowrap text-xs font-medium"
          aria-label="Kategori Utama"
        >
          <NuxtLink
            v-for="cat in subNavCategories"
            :key="cat.name"
            :to="cat.path"
            class="px-3 py-1 rounded-full text-brand-muted hover:text-brand-ink hover:bg-brand-canvas transition-colors no-underline"
          >
            {{ cat.name }}
          </NuxtLink>

          <NuxtLink
            to="/promos"
            class="px-3 py-1 rounded-full text-brand-accent font-semibold hover:bg-brand-canvas transition-colors no-underline flex items-center gap-1"
          >
            <span>Voucher &amp; Promo</span>
            <span
              class="bg-brand-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none"
              >%</span
            >
          </NuxtLink>
        </nav>
      </div>
    </div>

    <!-- Mobile Drawer View -->
    <NavbarMobileDrawer
      v-model:open="isMobileMenuOpen"
      v-model:search-query="searchQuery"
      :wishlist-count="wishlistStore.totalItems"
      :unread-notifications-count="notificationStore.unreadCount"
      :is-logged-in="clientLoggedIn"
      :is-admin="clientAdmin"
      @search="handleSearch"
      @logout="handleLogout"
    />
  </header>
</template>
