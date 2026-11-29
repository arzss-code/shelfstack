<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useInstantSearch } from '~/composables/useInstantSearch'
import SearchAutocompletePopover from '~/components/search/SearchAutocompletePopover.vue'

const searchQuery = ref('')
const containerRef = ref<HTMLElement | null>(null)
const instantSearch = useInstantSearch(searchQuery)

const emit = defineEmits<{
  focusSearch: [active: boolean]
}>()

let router: ReturnType<typeof useRouter> | null = null
try {
  router = useRouter()
} catch {
  router = null
}

function handleSubmit() {
  if (instantSearch.isOpen.value && instantSearch.activeIndex.value >= 0) {
    instantSearch.selectActiveItem()
    return
  }

  instantSearch.close()
  const trimmed = searchQuery.value.trim()
  if (router) {
    void router.push(trimmed ? { path: '/katalog', query: { q: trimmed } } : '/katalog')
  }
}

function handleFocus() {
  instantSearch.openOnFocus()
  emit('focusSearch', true)
}

function handleBlur() {
  emit('focusSearch', false)
}

function handleClickOutside(event: MouseEvent) {
  const target = event.target as Node | null
  if (!target) return
  if (instantSearch.isOpen.value && containerRef.value && !containerRef.value.contains(target)) {
    instantSearch.close()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleClickOutside, { passive: true })
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleClickOutside)
})
</script>

<template>
  <search
    ref="containerRef"
    class="relative w-full max-w-2xl mx-auto z-30"
    data-testid="hero-search-omnibox"
  >
    <form
      class="relative flex items-center w-full h-12 sm:h-[52px] rounded-full bg-brand-canvas/95 backdrop-blur-md border border-brand-hair pl-4 sm:pl-5 pr-1.5 shadow-floating focus-within:border-brand-accent focus-within:ring-2 focus-within:ring-brand-accent/15 transition-[border-color,box-shadow] duration-200"
      @submit.prevent="handleSubmit"
    >
      <i class="pi pi-search text-sm text-brand-muted shrink-0 mr-2.5" aria-hidden="true" />
      <input
        v-model="searchQuery"
        type="search"
        name="q"
        enterkeyhint="search"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        role="combobox"
        :aria-expanded="instantSearch.isOpen.value"
        aria-autocomplete="list"
        :aria-controls="instantSearch.isOpen.value ? 'hero-instant-search-popover' : undefined"
        :aria-activedescendant="
          instantSearch.activeIndex.value >= 0
            ? `search-option-${instantSearch.activeIndex.value}`
            : undefined
        "
        aria-label="Cari produk meja kerja, audio, atau kebutuhan rumah"
        class="w-full bg-transparent text-base sm:text-sm text-brand-ink placeholder:text-brand-faint focus:outline-none pr-2"
        placeholder="Cari keyboard, ketel kopi, kursi..."
        @focus="handleFocus"
        @blur="handleBlur"
        @click="instantSearch.openOnFocus"
        @keydown.down.prevent="instantSearch.navigateNext()"
        @keydown.up.prevent="instantSearch.navigatePrev()"
        @keydown.esc="instantSearch.close()"
      />

      <button
        type="submit"
        class="btn-tactile h-9 sm:h-10 px-4 sm:px-5 rounded-full bg-brand-accent hover:bg-brand-accent-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer border-0 shadow-whisper transition-colors duration-150 min-w-[44px] min-h-[36px]"
        aria-label="Cari sekarang"
      >
        <i class="pi pi-arrow-right text-xs" aria-hidden="true" />
        <span class="hidden sm:inline">Cari</span>
      </button>
    </form>

    <SearchAutocompletePopover
      popover-id="hero-instant-search-popover"
      :is-open="instantSearch.isOpen.value"
      :is-loading="instantSearch.isLoading.value"
      :error-message="instantSearch.errorMessage.value"
      :query="searchQuery"
      :products="instantSearch.products.value"
      :categories="instantSearch.categories.value"
      :active-index="instantSearch.activeIndex.value"
      :recent-searches="instantSearch.recentSearches.value"
      :popular-tags="instantSearch.popularTags"
      @select-category="instantSearch.selectCategory"
      @select-product="instantSearch.selectProduct"
      @submit-search="instantSearch.submitFullSearch"
      @select-tag="instantSearch.selectSearchTag"
      @remove-recent="instantSearch.removeRecentSearch"
      @clear-recent="instantSearch.clearRecentSearches"
      @retry="instantSearch.retrySearch"
      @close="instantSearch.close"
    />
  </search>
</template>
