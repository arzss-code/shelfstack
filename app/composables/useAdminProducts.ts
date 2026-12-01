import { ref, computed, watch, onMounted } from 'vue'
import { useProductStore } from '~/features/products/stores/product'
import type { Product } from '~/types/product'
import { sortProducts, type SortDir, type SortKey } from '~/features/products/utils/product-sort'
import { useAdminProductsTable } from '~/composables/useAdminProductsTable'
import { useUiToast } from '~/composables/useUiToast'
import { useUiConfirm } from '~/composables/useUiConfirm'

export function useAdminProducts() {
  const route = useRoute()
  const productStore = useProductStore()
  const toast = useUiToast()
  const confirm = useUiConfirm()

  const isFormVisible = ref(false)
  const editingProduct = ref<Product | null>(null)
  const isStockModalVisible = ref(false)
  const stockAuditProduct = ref<Product | null>(null)
  const isVariantModalVisible = ref(false)
  const variantProduct = ref<Product | null>(null)
  const isCategoryModalVisible = ref(false)
  const searchQuery = ref('')
  const activeTab = ref(
    route.query.tab === 'critical' ? '2' : route.query.tab === 'trash' ? '1' : '0',
  )
  const sortOption = ref('name-asc')
  const viewMode = ref<'grid' | 'table'>('grid')

  const PRODUCT_VIEW_STORAGE_KEY = 'shelfstack-admin-products-view'

  const {
    tableProducts,
    tableLoading,
    criticalCount: serverCriticalCount,
    tablePage,
    tablePageSize,
    tableTotalCount,
    tableTotalPages,
    fetchTableProducts,
    fetchTableFromFirstPage,
    setTablePageSize,
  } = useAdminProductsTable(activeTab, searchQuery, sortOption, viewMode)

  const setViewMode = (mode: 'grid' | 'table') => {
    viewMode.value = mode
    if (import.meta.client) {
      try {
        localStorage.setItem(PRODUCT_VIEW_STORAGE_KEY, mode)
      } catch {
        // Abaikan jika storage diblokir browser
      }
    }
    if (mode === 'table') {
      void fetchTableFromFirstPage()
    } else if (productStore.products.length === 0) {
      void productStore.fetchProducts()
    }
  }

  const resetProductFilters = () => {
    searchQuery.value = ''
    sortOption.value = 'name-asc'
    if (viewMode.value === 'table') {
      void fetchTableFromFirstPage()
    }
  }

  const sortOptionsList = [
    { value: 'name-asc', label: 'Nama A-Z' },
    { value: 'price-asc', label: 'Termurah' },
    { value: 'price-desc', label: 'Termahal' },
    { value: 'stock-asc', label: 'Stok tersedikit' },
  ]

  const openStockMovements = (product: Product) => {
    stockAuditProduct.value = product
    isStockModalVisible.value = true
  }

  const openVariantsModal = (product: Product) => {
    variantProduct.value = product
    isVariantModalVisible.value = true
  }

  const openCategoryManagerModal = () => {
    isCategoryModalVisible.value = true
  }

  const criticalStockProducts = computed(() =>
    productStore.products.filter((p) => (p.stock ?? 0) < 5),
  )

  const tabItems = computed(() => [
    { value: '0', label: 'Produk Aktif' },
    {
      value: '2',
      label: 'Stok Kritis',
      count:
        viewMode.value === 'table' && serverCriticalCount.value !== null
          ? serverCriticalCount.value
          : criticalStockProducts.value.length,
      countTone: 'danger' as const,
    },
    { value: '1', label: 'Keranjang Sampah' },
  ])

  const filteredProducts = computed(() => {
    if (viewMode.value === 'table') {
      return tableProducts.value
    }
    const src =
      activeTab.value === '1'
        ? productStore.deletedProducts
        : activeTab.value === '2'
          ? criticalStockProducts.value
          : productStore.products
    const q = searchQuery.value.trim().toLowerCase()
    const list = !q ? src : src.filter((p) => p.name.toLowerCase().includes(q))
    const [k, d] = sortOption.value.split('-') as [SortKey, SortDir]
    return sortProducts(list, k, d)
  })

  const tableIsLoading = computed(() =>
    viewMode.value === 'table' ? tableLoading.value : productStore.loading,
  )

  watch(activeTab, async (newVal) => {
    if (viewMode.value === 'table') {
      fetchTableFromFirstPage()
      return
    }
    if (newVal === '1' && productStore.deletedProducts.length === 0) {
      try {
        await productStore.fetchDeletedProducts()
      } catch {
        toast.show({
          title: 'Error',
          message: 'Gagal memuat keranjang sampah',
          tone: 'error',
        })
      }
    }
  })

  watch(sortOption, () => {
    if (viewMode.value === 'table') {
      fetchTableFromFirstPage()
    }
  })

  watch(tablePage, () => {
    if (viewMode.value === 'table') {
      void fetchTableProducts()
    }
  })

  onMounted(async () => {
    if (import.meta.client) {
      try {
        const saved = localStorage.getItem(PRODUCT_VIEW_STORAGE_KEY)
        if (saved === 'grid' || saved === 'table') {
          viewMode.value = saved
        }
      } catch {
        // Abaikan jika storage tidak tersedia
      }
    }
    try {
      if (viewMode.value === 'table') {
        await fetchTableProducts()
      } else {
        await productStore.fetchProducts()
      }
    } catch (error: unknown) {
      toast.show({
        title: 'Gagal Memuat Data',
        message: error instanceof Error ? error.message : 'Gagal mengambil daftar produk.',
        tone: 'error',
      })
    }
  })

  const openAddForm = () => {
    editingProduct.value = null
    isFormVisible.value = true
  }

  const openEditForm = (product: Product) => {
    editingProduct.value = product
    isFormVisible.value = true
  }

  const handleSave = async (
    name: string,
    price: number,
    description: string | null,
    link: string | null,
    file: File | null,
    stock = 0,
    categoryId: string | null = null,
  ) => {
    try {
      if (editingProduct.value) {
        await productStore.updateProduct(
          editingProduct.value.id,
          name,
          price,
          description,
          link,
          file,
          stock,
          categoryId,
          editingProduct.value.image_url ?? null,
        )
        toast.show({ title: 'Berhasil', message: 'Produk berhasil diperbarui.', tone: 'success' })
      } else {
        await productStore.addProduct(name, price, description, link, file, stock, categoryId)
        toast.show({
          title: 'Berhasil',
          message: 'Produk baru berhasil ditambahkan.',
          tone: 'success',
        })
      }
      if (viewMode.value === 'table') await fetchTableProducts()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Terjadi kesalahan tidak terduga.'
      const isRls = message.includes('row-level security policy')
      toast.show({
        title: isRls ? 'Akses Ditolak (RLS)' : 'Gagal Menyimpan',
        message: isRls ? 'Supabase menolak operasi. Pastikan RLS Policy sudah diatur.' : message,
        tone: 'error',
      })
    }
  }

  const confirmProductAction = (options: {
    header: string
    message: string
    tone: 'danger' | 'success'
    acceptLabel: string
    errorTitle: string
    run: () => Promise<void>
  }) => {
    confirm.require({
      header: options.header,
      message: options.message,
      tone: options.tone,
      acceptLabel: options.acceptLabel,
      rejectLabel: 'Batal',
      accept: async () => {
        try {
          await options.run()
        } catch (error: unknown) {
          toast.show({
            title: options.errorTitle,
            message: error instanceof Error ? error.message : 'Terjadi kesalahan.',
            tone: 'error',
          })
        }
      },
    })
  }

  const handleDelete = (id: number) => {
    confirmProductAction({
      header: 'Konfirmasi Penghapusan',
      message: 'Apakah Anda yakin ingin menghapus produk ini?',
      tone: 'danger',
      acceptLabel: 'Hapus',
      errorTitle: 'Gagal Menghapus',
      run: async () => {
        await productStore.deleteProduct(id)
        if (viewMode.value === 'table') await fetchTableProducts()
        toast.show({ title: 'Terhapus', message: 'Produk berhasil dihapus.', tone: 'success' })
      },
    })
  }

  const handleRestore = (id: number) => {
    confirmProductAction({
      header: 'Konfirmasi Restore',
      message: 'Apakah Anda yakin ingin mengembalikan produk ini dari keranjang sampah?',
      tone: 'success',
      acceptLabel: 'Restore',
      errorTitle: 'Gagal Mengembalikan',
      run: async () => {
        await productStore.restoreProduct(id)
        toast.show({ title: 'Berhasil', message: 'Produk berhasil dikembalikan.', tone: 'success' })
        if (viewMode.value === 'table') await fetchTableProducts()
        else void productStore.fetchProducts()
      },
    })
  }

  return {
    productStore,
    isFormVisible,
    editingProduct,
    isStockModalVisible,
    stockAuditProduct,
    isVariantModalVisible,
    variantProduct,
    isCategoryModalVisible,
    searchQuery,
    activeTab,
    sortOption,
    viewMode,
    sortOptionsList,
    tabItems,
    filteredProducts,
    tableLoading: tableIsLoading,
    tablePage,
    tablePageSize,
    tableTotalCount,
    tableTotalPages,
    fetchTableProducts,
    setTablePageSize,
    setViewMode,
    resetProductFilters,
    openStockMovements,
    openVariantsModal,
    openCategoryManagerModal,
    openAddForm,
    openEditForm,
    handleSave,
    handleDelete,
    handleRestore,
  }
}
