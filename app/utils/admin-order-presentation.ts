import type { OrderStatus } from '~/types/order'

export function getAdminOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'paid':
      return { variant: 'info' as const, label: 'Lunas' }
    case 'shipped':
      return { variant: 'info' as const, label: 'Dikirim' }
    case 'completed':
      return { variant: 'success' as const, label: 'Selesai' }
    case 'cancelled':
      return { variant: 'danger' as const, label: 'Dibatalkan' }
    case 'refunded':
      return { variant: 'danger' as const, label: 'Dikembalikan (Refund)' }
    case 'pending':
    default:
      return { variant: 'warning' as const, label: 'Menunggu' }
  }
}

export function getAdminOrderTransitionLabel(status: OrderStatus): string {
  switch (status) {
    case 'paid':
      return 'Tandai Lunas'
    case 'shipped':
      return 'Kirim Pesanan'
    case 'completed':
      return 'Selesaikan Pesanan'
    case 'cancelled':
      return 'Batalkan Pesanan'
    case 'refunded':
      return 'Refund Pesanan'
    default:
      return status
  }
}

export function getAdminOrderTransitionBtnVariant(status: OrderStatus) {
  switch (status) {
    case 'paid':
    case 'completed':
      return 'primary' as const
    case 'shipped':
      return 'accent' as const
    case 'cancelled':
    case 'refunded':
    default:
      return 'secondary' as const
  }
}

export function formatAdminOrderDate(dateStr?: string | null): string {
  if (!dateStr) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(dateStr))
  } catch {
    return dateStr
  }
}
