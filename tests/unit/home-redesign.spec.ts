import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import HomeHero from '~/components/home/HomeHero.vue'
import HomeCategoryShelf from '~/components/home/HomeCategoryShelf.vue'
import HomeFeaturedCategories from '~/components/home/HomeFeaturedCategories.vue'
import ProductCard from '~/features/products/components/ProductCard.vue'
import type { Product } from '~/types/product'

const mockAuth = {
  isLoggedIn: ref(false),
}

const mockStore = {
  products: [] as Product[],
  loading: false,
}

mockNuxtImport('useRouter', () => () => ({ push: vi.fn(), replace: vi.fn() }))
mockNuxtImport('useUiToast', () => () => ({ add: vi.fn(), show: vi.fn() }))

vi.mock('~/features/auth/composables/useAuth', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('~/features/products/stores/product', () => ({
  useProductStore: () => mockStore,
}))

const globalStubs = {
  NuxtLink: {
    template: '<a :href="to"><slot /></a>',
    props: ['to'],
  },
}

const sampleProducts: Product[] = [
  {
    id: 1,
    name: 'Keyboard Mekanikal Nirkabel 75%',
    price: 1450000,
    stock: 15,
    image_url: '/images/products/keyboard-75-black.jpg',
    gallery_urls: [
      '/images/products/keyboard-75-black.jpg',
      '/images/products/keyboard-75-angle.jpg',
    ],
    category_id: '28082f15-1fd6-425e-9f6e-ed197c591c39',
    is_featured: true,
    rating: 4.9,
  },
  {
    id: 2,
    name: 'Dripper Kopi Keramik Pour-Over V60',
    price: 285000,
    stock: 20,
    image_url: '/images/products/dripper-v60-white.jpg',
    category_id: '4ca7076f-667c-45f4-aea6-cd76356a5ef2',
    rating: 4.8,
  },
]

describe('Shop-Inspired Homepage Redesign & Micro-Motion', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockAuth.isLoggedIn.value = false
    mockStore.products = [...sampleProducts]
    mockStore.loading = false
  })

  it('HomeHero: renders above-the-fold instant search omnibox, category pills, H1, and carousel controls', async () => {
    const wrapper = mount(HomeHero, {
      global: { stubs: globalStubs },
    })

    expect(wrapper.find('[data-testid="hero-search-omnibox"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="hero-category-pills"]').exists()).toBe(true)
    expect(wrapper.find('h1').text()).toBe('Meja kerja rapi, fokus terjaga.')
    expect(wrapper.find('a[href="/katalog"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/c/tech"]').exists()).toBe(true)

    // Switch carousel slide to Living & verify headline transitions without duplicate H1
    const slide2Btn = wrapper.find('button[aria-label*="slide 2"]')
    expect(slide2Btn.exists()).toBe(true)
    await slide2Btn.trigger('click')
    expect(wrapper.find('h2').text()).toContain('Ritual seduh pagi')
  })

  it('HomeCategoryShelf: switches tabs with directional rail transition classes and filters category products', async () => {
    const wrapper = mount(HomeCategoryShelf, {
      global: { stubs: globalStubs },
    })

    const tabButtons = wrapper.findAll('button[role="tab"]')
    expect(tabButtons.length).toBeGreaterThanOrEqual(3)

    // Click "Rumah & Dapur" tab (index 2: Semua, Tech, Rumah)
    await tabButtons[2]!.trigger('click')
    expect(wrapper.text()).toContain('Dripper Kopi Keramik Pour-Over V60')
    expect(wrapper.find('.rail-enter-next').exists()).toBe(true)

    // Switch back toward "Semua" -> triggers reverse direction class
    await tabButtons[0]!.trigger('click')
    expect(wrapper.find('.rail-enter-prev').exists()).toBe(true)
  })

  it('HomeFeaturedCategories: renders spotlight cards with dual preview thumbnails inside each category card', () => {
    const wrapper = mount(HomeFeaturedCategories, {
      global: { stubs: globalStubs },
    })

    const cards = wrapper.findAll('[data-testid="featured-category-card"]')
    expect(cards).toHaveLength(5)
    // Cover backdrop + 2 mini preview thumbnails = 3 images per spotlight card
    expect(cards[0]!.findAll('img')).toHaveLength(3)
    expect(cards[0]!.find('[data-testid="category-badge"]').text()).toBe('1 Produk Tersedia')
  })

  it('ProductCard: renders secondary gallery image for desktop hover swap when available and in stock', () => {
    const wrapper = mount(ProductCard, {
      props: {
        product: sampleProducts[0]!,
        hideActions: true,
      },
      global: { stubs: globalStubs },
    })

    const imgs = wrapper.findAll('img')
    expect(imgs).toHaveLength(2)
    expect(imgs[1]!.attributes('src')).toBe('/images/products/keyboard-75-angle.jpg')
  })
})
