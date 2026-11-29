<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import type { NotificationItem } from '../../shared/schemas/notification'
import { useNotificationStore } from '~/features/notifications/stores/notifications'
import AccountSidebar from '~/components/account/AccountSidebar.vue'
import NotificationHeader from '~/components/notification/NotificationHeader.vue'
import NotificationCard from '~/components/notification/NotificationCard.vue'

definePageMeta({
  middleware: 'auth',
})

useSeoMeta({
  title: 'Pusat Notifikasi - ShelfStack',
  description:
    'Kelola seluruh riwayat notifikasi pesanan, pembayaran, dan informasi akun Anda di ShelfStack.',
})

const notificationStore = useNotificationStore()
const { items, unreadCount, isLoading, isLoadingMore, hasMore, desktopPermission } =
  storeToRefs(notificationStore)

const activeTab = ref<'all' | 'unread' | 'orders' | 'system'>('all')

onMounted(async () => {
  notificationStore.initDesktopPermission()
  if (items.value.length === 0) {
    await notificationStore.fetchNotifications(true)
  }
})

const filteredItems = computed<NotificationItem[]>(() => {
  if (activeTab.value === 'unread') {
    return items.value.filter((item: NotificationItem) => !item.is_read)
  }
  if (activeTab.value === 'orders') {
    return items.value.filter(
      (item: NotificationItem) =>
        item.type === 'order_created' ||
        item.type === 'payment_success' ||
        item.type === 'order_shipped' ||
        item.type === 'order_completed' ||
        item.type === 'order_cancelled',
    )
  }
  if (activeTab.value === 'system') {
    return items.value.filter((item: NotificationItem) => item.type === 'system')
  }
  return items.value
})

const handleToggleDesktopPermission = async () => {
  if (desktopPermission.value !== 'granted') {
    await notificationStore.requestDesktopPermission()
  }
}

const handleNavigate = async (item: NotificationItem) => {
  if (!item.is_read) {
    await notificationStore.markAsRead(item.id)
  }
}
</script>

<template>
  <div class="space-y-6 pb-20">
    <!-- Breadcrumbs -->
    <nav
      aria-label="Breadcrumbs"
      class="flex items-center gap-2 text-xs font-medium text-brand-muted pb-2 overflow-x-auto"
    >
      <NuxtLink to="/" class="hover:text-brand-ink no-underline text-brand-muted transition-colors">
        ShelfStack
      </NuxtLink>
      <span class="text-brand-faint">/</span>
      <span class="text-brand-ink font-semibold">Notifikasi</span>
    </nav>

    <!-- 2-Column Master Layout -->
    <div class="flex flex-col xl:flex-row gap-6 items-start">
      <AccountSidebar />

      <div class="flex-1 min-w-0 w-full space-y-6">
        <!-- Page Header & Filter Tabs (Modular Component) -->
        <NotificationHeader
          v-model:active-tab="activeTab"
          :unread-count="unreadCount"
          :total-count="items.length"
          :desktop-permission="desktopPermission"
          @mark-all-as-read="notificationStore.markAllAsRead"
          @toggle-desktop-permission="handleToggleDesktopPermission"
        />

        <!-- Notification List -->
        <UiCard surface="shop" :padded="false" overflow-hidden>
          <!-- Loading -->
          <div
            v-if="isLoading"
            class="divide-y divide-brand-hairsoft"
            role="status"
            aria-busy="true"
          >
            <span class="sr-only">Memuat daftar notifikasi...</span>
            <div v-for="n in 4" :key="n" class="p-4 flex items-start gap-3">
              <UiSkeleton width="w-9 shrink-0" height="h-9" shape="pill" />
              <div class="flex-1 min-w-0 space-y-2">
                <UiSkeleton width="w-40" height="h-4" shape="pill" />
                <UiSkeleton width="w-full" height="h-3.5" shape="pill" />
              </div>
            </div>
          </div>

          <!-- Empty State -->
          <div v-else-if="filteredItems.length === 0" class="p-4">
            <UiEmptyState
              mascot="empty-search"
              icon="pi-bell-slash"
              :title="
                activeTab === 'unread'
                  ? 'Semua Notifikasi Telah Dibaca'
                  : 'Belum Ada Notifikasi untuk Kategori Ini'
              "
              :description="
                activeTab === 'unread'
                  ? 'Beralih ke tab Semua untuk melihat riwayat pembaruan sebelumnya.'
                  : 'Pembaruan otomatis pesanan, pembayaran Midtrans, dan pengiriman kurir akan muncul di sini.'
              "
              action-label="Mulai Belanja"
              @action="navigateTo('/katalog')"
            />
          </div>

          <!-- Items (Modular NotificationCard) -->
          <div v-else class="divide-y divide-brand-hairsoft">
            <NotificationCard
              v-for="item in filteredItems"
              :key="item.id"
              :item="item"
              @read="notificationStore.markAsRead"
              @navigate="handleNavigate"
            />
          </div>

          <!-- Cursor Pagination Load More -->
          <div
            v-if="hasMore && activeTab === 'all'"
            class="p-4 text-center border-t border-brand-hairsoft bg-brand-canvas-soft/30"
          >
            <UiButton
              variant="outline"
              size="sm"
              :loading="isLoadingMore"
              @click="notificationStore.loadMore"
            >
              {{ isLoadingMore ? 'Memuat notifikasi...' : 'Muat Lebih Banyak' }}
            </UiButton>
          </div>
        </UiCard>
      </div>
    </div>
  </div>
</template>
