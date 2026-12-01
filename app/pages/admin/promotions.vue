<script setup lang="ts">
import AdminPageHeader from '~/components/admin/AdminPageHeader.vue'
import AdminFlashDealModal from '~/components/admin/promotions/AdminFlashDealModal.vue'
import AdminFlashDealTable from '~/components/admin/promotions/AdminFlashDealTable.vue'
import UiInput from '~/components/ui/UiInput.vue'
import UiSelect from '~/components/ui/UiSelect.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useSeoMeta({
  title: 'Promo & Flash Sale - Admin ShelfStack',
})

const {
  deals,
  products,
  counts,
  loading,
  errorMsg,
  searchQuery,
  statusFilter,
  statusOptions,
  currentPage,
  pageSize,
  totalCount,
  totalPages,
  hasActiveFilters,
  fetchDeals,
  resetFilters,
  setPageSize,
  triggerSearchNow,
  isModalOpen,
  editingDeal,
  openCreate,
  openEdit,
  confirmArchive,
} = useAdminPromotions()
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Promo &amp; Flash Sale"
      subtitle="Jadwal promo berbatas waktu dan kuota klaim produk."
    >
      <template #actions>
        <UiButton
          variant="outline"
          size="sm"
          icon="pi-refresh"
          :loading="loading"
          @click="fetchDeals"
        >
          Muat Ulang
        </UiButton>
        <UiButton variant="primary" size="sm" icon="pi-plus" @click="openCreate">
          Buat Flash Sale
        </UiButton>
      </template>
    </AdminPageHeader>

    <!-- Status Summary & Filter Toolbar -->
    <div
      class="relative z-20 flex flex-col items-stretch justify-between gap-3 rounded-card border border-brand-hair bg-brand-canvas p-3 shadow-whisper sm:flex-row sm:items-center"
    >
      <form class="w-full sm:w-72" @submit.prevent="triggerSearchNow">
        <label for="admin-promotions-search" class="sr-only">Cari nama produk flash sale</label>
        <UiInput
          id="admin-promotions-search"
          v-model="searchQuery"
          size="sm"
          type="search"
          placeholder="Cari produk atau slug..."
          left-icon="pi-search"
        />
      </form>

      <div class="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
        <div class="hidden lg:flex items-center gap-2 text-xs text-brand-muted mr-1 tabular-nums">
          <span>{{ counts.active }} aktif</span>
          <span>/</span>
          <span>{{ counts.expired }} berakhir</span>
        </div>
        <div class="w-full sm:w-48">
          <UiSelect
            id="admin-promotions-status"
            v-model="statusFilter"
            :options="statusOptions"
            prefix="Status:"
            size="sm"
            block
            pill
          />
        </div>
        <UiButton v-if="hasActiveFilters" variant="ghost" size="sm" @click="resetFilters">
          Reset
        </UiButton>
      </div>
    </div>

    <UiAlert v-if="errorMsg" tone="danger" class="text-xs">
      <div class="flex items-center justify-between gap-3">
        <span>{{ errorMsg }}</span>
        <UiButton size="sm" variant="outline" @click="fetchDeals">Coba Lagi</UiButton>
      </div>
    </UiAlert>

    <div v-if="loading && deals.length === 0" class="space-y-3" aria-busy="true">
      <div v-for="i in 4" :key="i" class="h-20 rounded-card bg-brand-field animate-pulse" />
    </div>

    <UiEmptyState
      v-else-if="deals.length === 0"
      icon="pi-bolt"
      :title="
        hasActiveFilters ? 'Tidak Ada Kampanye Flash Sale Cocok' : 'Belum Ada Kampanye Flash Sale'
      "
      :description="
        hasActiveFilters
          ? 'Coba ubah filter status atau kata kunci produk.'
          : 'Buat kampanye Flash Sale resmi agar blok promo dan hitung mundur aktif di beranda toko.'
      "
      :action-label="hasActiveFilters ? 'Reset Filter' : 'Buat Flash Sale Pertama'"
      @action="hasActiveFilters ? resetFilters() : openCreate()"
    />

    <AdminFlashDealTable
      v-else
      :deals="deals"
      :loading="loading"
      :page="currentPage"
      :page-size="pageSize"
      :total-count="totalCount"
      :total-pages="totalPages"
      @update:page="(p) => (currentPage = p)"
      @update:page-size="setPageSize"
      @edit="openEdit"
      @archive="confirmArchive"
    />

    <AdminFlashDealModal
      :show="isModalOpen"
      :editing-deal="editingDeal"
      :products="products"
      @close="isModalOpen = false"
      @saved="fetchDeals"
    />
  </div>
</template>
