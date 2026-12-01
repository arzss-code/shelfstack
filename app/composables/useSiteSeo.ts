import { computed, type Ref } from 'vue'
import type { Product } from '~/types/product'

export const NOINDEX_SEO_PREFIXES = [
  '/admin',
  '/account',
  '/auth',
  '/cart',
  '/wishlist',
  '/checkout',
  '/notifications',
  '/orders',
] as const

export function resolvePublicSiteUrl(): string {
  const nuxtApp = typeof tryUseNuxtApp === 'function' ? tryUseNuxtApp() : null
  if (!nuxtApp) return 'https://shelfstack.atsiilaarya.me'
  const config = useRuntimeConfig()
  return (config.public?.siteUrl as string) || 'https://shelfstack.atsiilaarya.me'
}

export function isPrivateSeoPath(path: string): boolean {
  const cleanPath = path.split('?')[0]?.split('#')[0] || '/'
  return NOINDEX_SEO_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
  )
}

export function buildCanonicalUrl(siteUrl: string, rawPath: string): string {
  const base = (siteUrl || 'https://shelfstack.atsiilaarya.me').replace(/\/+$/, '')
  const cleanPath = rawPath.split('?')[0]?.split('#')[0] || '/'
  const normalizedPath = cleanPath.length > 1 ? cleanPath.replace(/\/+$/, '') : cleanPath || '/'
  return `${base}${normalizedPath}`
}

/**
 * Emits global `robots` directives (noindex on private/transactional routes)
 * and a default canonical URL that public detail pages can override reactively.
 */
export function useGlobalSeoDefaults() {
  if (typeof tryUseNuxtApp === 'function' && !tryUseNuxtApp()) return
  const route = useRoute()
  const siteUrl = computed(() => resolvePublicSiteUrl())

  const robotsContent = computed(() =>
    isPrivateSeoPath(route.path) ? 'noindex, nofollow' : 'index, follow',
  )

  useHead({
    meta: [{ key: 'robots', name: 'robots', content: robotsContent }],
    link: [
      {
        key: 'canonical',
        rel: 'canonical',
        href: computed(() =>
          isPrivateSeoPath(route.path) ? '' : buildCanonicalUrl(siteUrl.value, route.path),
        ),
      },
    ],
  })
}

export function useCanonicalPathOverride(pathGetter: () => string | null | undefined) {
  if (typeof tryUseNuxtApp === 'function' && !tryUseNuxtApp()) return
  const siteUrl = computed(() => resolvePublicSiteUrl())

  useHead({
    link: [
      {
        key: 'canonical',
        rel: 'canonical',
        href: computed(() => {
          const target = pathGetter()
          return target ? buildCanonicalUrl(siteUrl.value, target) : ''
        }),
      },
    ],
  })
}

export function useProductDetailSeo(
  product: Ref<Product | null>,
  activeFlashDeal: Ref<{ promo_price_cents: number } | null>,
  loading: Ref<boolean>,
) {
  useSeoMeta({
    title: () =>
      product.value ? `${product.value.name} - ShelfStack` : 'Detail Produk - ShelfStack',
    description: () =>
      product.value?.description || 'Beli produk berkualitas tinggi terkurasi resmi di ShelfStack.',
    ogTitle: () => (product.value ? `${product.value.name} - ShelfStack` : 'Detail Produk'),
    ogDescription: () =>
      product.value?.description || 'Beli produk berkualitas tinggi terkurasi resmi di ShelfStack.',
    ogImage: () => product.value?.image_url || undefined,
    robots: () => (!loading.value && !product.value ? 'noindex, nofollow' : 'index, follow'),
  })

  useCanonicalPathOverride(() =>
    product.value ? `/product/${product.value.slug || product.value.id}` : null,
  )

  if (typeof tryUseNuxtApp === 'function' && !tryUseNuxtApp()) return
  const siteUrl = computed(() => resolvePublicSiteUrl())

  useHead({
    script: [
      {
        type: 'application/ld+json',
        innerHTML: computed(() => {
          if (!product.value) return ''
          const effectivePrice = activeFlashDeal.value
            ? activeFlashDeal.value.promo_price_cents / 100
            : product.value.price
          const reviewCount = product.value.review_count ?? 0
          const hasValidRating = (product.value.rating ?? 0) > 0 && reviewCount > 0
          const schema = {
            '@context': 'https://schema.org/',
            '@type': 'Product',
            name: product.value.name,
            image: product.value.image_url ? [product.value.image_url] : [],
            description: product.value.description || 'Produk terkurasi resmi ShelfStack.',
            sku: `SKU-${product.value.id}`,
            brand: { '@type': 'Brand', name: 'ShelfStack' },
            offers: {
              '@type': 'Offer',
              url: buildCanonicalUrl(
                siteUrl.value,
                `/product/${product.value.slug || product.value.id}`,
              ),
              priceCurrency: 'IDR',
              price: effectivePrice,
              availability:
                product.value.stock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
            },
            ...(hasValidRating
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: product.value.rating,
                    reviewCount,
                    bestRating: 5,
                    worstRating: 1,
                  },
                }
              : {}),
          }
          return JSON.stringify(schema)
        }),
      },
    ],
  })
}
