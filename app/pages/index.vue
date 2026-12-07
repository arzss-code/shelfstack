<script setup lang="ts">
import { useProductStore } from '~/features/products/stores/product'
import { sanitizeUserErrorMessage } from '~/utils/error-message'
import { buildCanonicalUrl } from '~/composables/useSiteSeo'

const config = useRuntimeConfig()
const siteUrl = computed(
  () => (config.public?.siteUrl as string) || 'https://shelfstack.atsiilaarya.me',
)

useSeoMeta({
  title: 'ShelfStack - Perlengkapan Kerja & Ruang Hidup Modern',
  description:
    'ShelfStack: Toko online kebutuhan kerja, rumah tangga, audio studio, dan furnitur minimalis modern. Belanja aman, original, dan bergaransi.',
  ogTitle: 'ShelfStack - Perlengkapan Kerja & Ruang Hidup Modern',
  ogDescription:
    'ShelfStack: Toko online kebutuhan kerja, rumah tangga, audio studio, dan furnitur minimalis modern. Belanja aman, original, dan bergaransi.',
  ogUrl: () => buildCanonicalUrl(siteUrl.value, '/'),
})

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'ShelfStack',
          url: buildCanonicalUrl(siteUrl.value, '/'),
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${buildCanonicalUrl(siteUrl.value, '/katalog')}?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        }),
      ),
    },
  ],
})

const productStore = useProductStore()
const toast = useUiToast()

const { error: loadError } = await useAsyncData('home-featured-products', async () => {
  if (productStore.products.length > 0) return productStore.products
  if (typeof productStore.fetchAllProducts === 'function') {
    await productStore.fetchAllProducts()
  } else {
    await productStore.fetchProducts()
  }
  return productStore.products
})

onMounted(() => {
  if (loadError.value) {
    toast.add({
      severity: 'error',
      summary: 'Gagal Memuat Produk',
      detail: sanitizeUserErrorMessage(
        loadError.value,
        'Daftar produk belum dapat dimuat saat ini.',
      ),
      life: 5000,
    })
  }
})

const featured = computed(() => {
  const list = productStore.products
  return list.length >= 8 ? list.slice(4, 8) : list.slice(0, 4)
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
