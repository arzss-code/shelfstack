<script setup lang="ts">
import { useProductStore } from '~/features/products/stores/product'
import { sanitizeUserErrorMessage } from '~/utils/error-message'

useSeoMeta({
  title: 'ShelfStack - Perlengkapan Kerja & Ruang Hidup Modern',
  description:
    'ShelfStack: Toko online kebutuhan kerja, rumah tangga, audio studio, dan furnitur minimalis modern. Belanja aman, original, dan bergaransi.',
})

const productStore = useProductStore()
const toast = useUiToast()

const featured = computed(() => {
  const list = productStore.products
  return list.length >= 8 ? list.slice(4, 8) : list.slice(0, 4)
})

onMounted(async () => {
  try {
    if (typeof productStore.fetchAllProducts === 'function') {
      await productStore.fetchAllProducts()
    } else {
      await productStore.fetchProducts()
    }
  } catch (error: unknown) {
    toast.add({
      severity: 'error',
      summary: 'Gagal Memuat Produk',
      detail: sanitizeUserErrorMessage(error, 'Daftar produk belum dapat dimuat saat ini.'),
      life: 5000,
    })
  }
})
</script>

<template>
  <div class="space-y-12 sm:space-y-14 lg:space-y-16">
    <HomeHero />
    <HomeCategoryShelf />
    <HomeAssurances />
    <HomeFeaturedCategories />
    <HomeFlashDeals />
    <HomeFeaturedProducts :products="featured" :loading="productStore.loading" />
    <HomeFeatures />
    <HomeReviews />
    <HomePromoCTA />
  </div>
</template>
