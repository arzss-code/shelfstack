import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import OrderReturnStatusCard from '../../app/components/orders/OrderReturnStatusCard.vue'
import OrderReturnModal from '../../app/components/orders/OrderReturnModal.vue'
import AdminReturnMetrics from '../../app/components/admin/returns/AdminReturnMetrics.vue'
import AdminReturnDetailModal from '../../app/components/admin/returns/AdminReturnDetailModal.vue'
import type { ReturnRequestItem } from '../../shared/schemas/return-request'

const { mockToastShow, mockFetch } = vi.hoisted(() => {
  const fMock = vi.fn() as unknown as ReturnType<typeof vi.fn> & {
    create: () => unknown
    raw: ReturnType<typeof vi.fn>
  }
  fMock.create = () => fMock
  fMock.raw = vi.fn()
  return {
    mockToastShow: vi.fn(),
    mockFetch: fMock,
  }
})

vi.mock('ofetch', () => ({
  $fetch: mockFetch,
  ofetch: mockFetch,
  createFetch: () => mockFetch,
}))

vi.stubGlobal('$fetch', mockFetch)

vi.mock('~/composables/useUiToast', () => ({
  useUiToast: () => ({
    show: mockToastShow,
    remove: vi.fn(),
    toasts: { value: [] },
  }),
}))

vi.mock('~/composables/useUiConfirm', () => ({
  useUiConfirm: () => ({
    require: (opts: { accept?: () => void }) => opts.accept?.(),
  }),
}))

describe('OrderReturnStatusCard Component', () => {
  const baseTicket: ReturnRequestItem = {
    id: 'b1234567-89ab-cdef-0123-456789abcdef',
    order_id: 'ord-12345',
    user_id: 'user-001',
    reason_type: 'defective',
    solution_type: 'refund',
    status: 'requested',
    customer_notes: 'Layar perangkat berkedip dan mati total setelah 2 jam pemakaian.',
    proof_image_urls: ['https://example.com/proof1.jpg'],
    unboxing_video_url: null,
    return_courier: null,
    return_tracking_number: null,
    replacement_courier: null,
    replacement_tracking_number: null,
    admin_notes: null,
    refund_amount_cents: 500000,
    restocked_at: null,
    resolved_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  it('merender status requested dengan label Menunggu Peninjauan dan 4-tahap stepper', () => {
    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: baseTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('Status Klaim Garansi & Retur')
    expect(wrapper.text()).toContain('Menunggu Peninjauan')
    expect(wrapper.text()).toContain('Cacat Pabrik / Kendala Fungsi')
    expect(wrapper.text()).toContain('Diajukan')
    expect(wrapper.text()).toContain('Inspeksi Gudang')
  })

  it('menampilkan alamat gudang dan form resi saat status approved dan resi belum diinput', () => {
    const approvedTicket: ReturnRequestItem = {
      ...baseTicket,
      status: 'approved',
    }

    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: approvedTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('Disetujui (Menunggu Kiriman Balik)')
    expect(wrapper.text()).toContain('Alamat Pengiriman Balik ke Gudang')
    expect(wrapper.text()).toContain('Kota Semarang')
    expect(wrapper.text()).toContain('Konfirmasi Nomor Resi Pengiriman')
  })

  it('menampilkan informasi resi pengiriman balik saat sudah diinput oleh pelanggan', () => {
    const shippedTicket: ReturnRequestItem = {
      ...baseTicket,
      status: 'approved',
      return_courier: 'jne',
      return_tracking_number: 'JNE9876543210',
    }

    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: shippedTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('JNE - JNE9876543210')
    expect(wrapper.text()).toContain('Paket sedang dalam perjalanan')
  })

  it('menampilkan pesan unit tiba di gudang saat status item_received', () => {
    const receivedTicket: ReturnRequestItem = {
      ...baseTicket,
      status: 'item_received',
    }

    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: receivedTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('Barang Diterima di Gudang')
    expect(wrapper.text()).toContain('Unit Tiba di Gudang')
  })

  it('menampilkan alert penolakan dan catatan admin saat status rejected', () => {
    const rejectedTicket: ReturnRequestItem = {
      ...baseTicket,
      status: 'rejected',
      admin_notes: 'Kerusakan diakibatkan kelalaian pengguna (tercebur ke dalam air).',
    }

    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: rejectedTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('Pengajuan Ditolak')
    expect(wrapper.text()).toContain('Klaim Tidak Dapat Disetujui')
    expect(wrapper.text()).toContain('Kerusakan diakibatkan kelalaian pengguna')
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('menampilkan konfirmasi resolusi tuntas saat status completed', () => {
    const completedTicket: ReturnRequestItem = {
      ...baseTicket,
      status: 'completed',
      solution_type: 'replacement',
      replacement_courier: 'sicepat',
      replacement_tracking_number: '001122334455',
    }

    const wrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: completedTicket,
        orderId: 'ord-12345',
      },
    })

    expect(wrapper.text()).toContain('Klaim Selesai')
    expect(wrapper.text()).toContain('Resolusi Tuntas')
    expect(wrapper.text()).toContain('SICEPAT')
    expect(wrapper.text()).toContain('001122334455')
  })

  it('menampilkan tombol Batalkan Pengajuan pada status requested dan Ajukan Klaim Ulang saat rejected', async () => {
    mockFetch.mockResolvedValueOnce({
      status: 'success',
      data: { ...baseTicket, status: 'cancelled' },
    })

    const requestedWrapper = mount(OrderReturnStatusCard, {
      props: { ticket: baseTicket, orderId: 'ord-12345' },
    })
    const cancelBtn = requestedWrapper.findAll('button').find((b) => b.text().includes('Batalkan'))
    expect(cancelBtn).toBeDefined()
    await cancelBtn!.trigger('click')
    await flushPromises()
    expect(mockFetch).toHaveBeenCalledWith('/api/orders/ord-12345/return-requests/cancel', {
      method: 'POST',
    })
    expect(requestedWrapper.emitted('refetch')).toBeTruthy()

    const rejectedWrapper = mount(OrderReturnStatusCard, {
      props: {
        ticket: { ...baseTicket, status: 'rejected' },
        orderId: 'ord-12345',
        canReapply: true,
      },
    })
    const reapplyBtn = rejectedWrapper
      .findAll('button')
      .find((b) => b.text().includes('Ajukan Klaim Ulang'))
    expect(reapplyBtn).toBeDefined()
    await reapplyBtn!.trigger('click')
    expect(rejectedWrapper.emitted('reapply')).toBeTruthy()
  })

  it('OrderReturnModal memancarkan event success setelah submit berhasil', async () => {
    const createdTicket: ReturnRequestItem = {
      ...baseTicket,
      id: 'new-ticket-id',
      customer_notes: 'Produk cacat pabrik pada engsel meja kerja saat baru dibuka.',
    }
    mockFetch.mockImplementation((url: string) => {
      if (url === '/api/returns/upload') {
        return Promise.resolve({
          status: 'success',
          data: {
            file_url:
              'https://demo.supabase.co/storage/v1/object/sign/return-proofs/u1/p.jpg?token=1',
          },
        })
      }
      return Promise.resolve({ status: 'success', data: createdTicket })
    })

    const wrapper = mount(OrderReturnModal, {
      props: {
        modelValue: true,
        orderId: 'ord-12345',
        orderNumber: 'ORD-12345',
      },
      global: {
        stubs: {
          UiModal: {
            props: ['visible'],
            template: '<div v-if="visible"><slot /><slot name="footer" /></div>',
          },
        },
      },
    })

    await wrapper
      .find('textarea')
      .setValue('Produk cacat pabrik pada engsel meja kerja saat baru dibuka.')
    const fileInput = wrapper.find('input[type="file"]')
    Object.defineProperty(fileInput.element, 'files', {
      value: [new File(['img'], 'proof.jpg', { type: 'image/jpeg' })],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()

    // Reset saat modal ditutup sebelum submit
    await wrapper.setProps({ modelValue: false })
    await nextTick()
    expect(wrapper.find('textarea').exists()).toBe(false)

    await wrapper.setProps({ modelValue: true })
    await nextTick()
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('')

    await wrapper
      .find('textarea')
      .setValue('Produk cacat pabrik pada engsel meja kerja saat baru dibuka.')
    Object.defineProperty(wrapper.find('input[type="file"]').element, 'files', {
      value: [new File(['img'], 'proof.jpg', { type: 'image/jpeg' })],
      configurable: true,
    })
    await wrapper.find('input[type="file"]').trigger('change')
    await flushPromises()

    const submitBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Kirim Pengajuan Retur'))
    expect(submitBtn).toBeDefined()
    await submitBtn!.trigger('click')
    await flushPromises()

    expect(wrapper.emitted('success')).toBeTruthy()
    expect(wrapper.emitted('success')?.[0]).toEqual([createdTicket])
    expect(wrapper.emitted('update:modelValue')?.slice(-1)[0]).toEqual([false])
  })

  it('AdminReturnMetrics memancarkan toggle filter status saat kartu diklik', async () => {
    const wrapper = mount(AdminReturnMetrics, {
      props: {
        metrics: { requested: 3, approved: 2, item_received: 1, completed: 4 },
        activeStatus: 'all',
      },
    })

    const requestedCard = wrapper.findAll('button')[0]
    await requestedCard!.trigger('click')
    expect(wrapper.emitted('selectStatus')?.[0]).toEqual(['requested'])

    await wrapper.setProps({ activeStatus: 'requested' })
    await requestedCard!.trigger('click')
    expect(wrapper.emitted('selectStatus')?.[1]).toEqual(['all'])
  })

  it('AdminReturnDetailModal mereset state antar tiket, memakai selector kurir kanonik, dan fallback gambar gagal muat', async () => {
    const replacementTicket: ReturnRequestItem = {
      ...baseTicket,
      id: 'ticket-a',
      status: 'item_received',
      solution_type: 'replacement',
    }

    const wrapper = mount(AdminReturnDetailModal, {
      props: {
        modelValue: true,
        ticket: replacementTicket,
      },
      global: {
        stubs: {
          UiModal: {
            props: ['visible'],
            template: '<div v-if="visible"><slot /><slot name="footer" /></div>',
          },
        },
      },
    })

    expect(wrapper.find('select#replace-courier').exists()).toBe(true)

    await wrapper.find('textarea#admin-decision-notes').setValue('Catatan tiket A')
    const completeBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Selesaikan Klaim Retur'))
    await completeBtn!.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Nomor resi unit pengganti wajib diisi minimal 5 karakter')

    // Simulasikan gambar gagal dimuat -> tampil fallback tile
    const img = wrapper.find('img[alt="Bukti retur"]')
    expect(img.exists()).toBe(true)
    await img.trigger('error')
    await nextTick()
    expect(wrapper.text()).toContain('Gagal dimuat')

    // Ganti ke tiket B -> catatan & error harus ikut ter-reset bersih
    await wrapper.setProps({
      ticket: {
        ...baseTicket,
        id: 'ticket-b',
        status: 'requested',
        admin_notes: null,
      },
    })
    await nextTick()
    expect(
      (wrapper.find('textarea#admin-decision-notes').element as HTMLTextAreaElement).value,
    ).toBe('')
    expect(wrapper.text()).not.toContain('Nomor resi unit pengganti wajib diisi')
  })
})
