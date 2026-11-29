export interface HeroSlide {
  id: string
  eyebrow: string
  headline: string
  subcopy: string
  ctaLabel: string
  ctaTo: string
  secondaryLabel: string
  secondaryTo: string
  poster: string
  webmSrc: string | null
  mp4Src: string | null
  glowLeft: string
  glowRight: string
  tone: 'dark-video'
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'workspace',
    eyebrow: 'Meja Kerja & Audio',
    headline: 'Meja kerja rapi, fokus terjaga.',
    subcopy: 'Keyboard aluminium CNC, headphone ANC studio, dan stand kokoh siap pakai.',
    ctaLabel: 'Lihat Katalog',
    ctaTo: '/katalog',
    secondaryLabel: 'Koleksi Tech',
    secondaryTo: '/c/tech',
    poster: '/images/home/hero-workspace-poster.jpg',
    webmSrc: '/videos/home/hero-workspace.webm',
    mp4Src: '/videos/home/hero-workspace.mp4',
    glowLeft: 'rgba(18, 19, 26, 0.35)',
    glowRight: 'rgba(0, 102, 255, 0.24)',
    tone: 'dark-video',
  },
  {
    id: 'living',
    eyebrow: 'Ruang Seduh & Dapur',
    headline: 'Ritual seduh pagi yang tenang.',
    subcopy: 'Ketel leher angsa stainless, V60 porselen, dan gelas borosilikat pilihan.',
    ctaLabel: 'Jelajahi Rumah',
    ctaTo: '/c/home',
    secondaryLabel: 'Promo Aktif',
    secondaryTo: '/promos',
    poster: '/images/home/hero-living-poster.jpg',
    webmSrc: '/videos/home/hero-living.webm',
    mp4Src: '/videos/home/hero-living.mp4',
    glowLeft: 'rgba(26, 22, 18, 0.35)',
    glowRight: 'rgba(196, 128, 66, 0.24)',
    tone: 'dark-video',
  },
  {
    id: 'curation',
    eyebrow: 'Etalase Resmi ShelfStack',
    headline: 'Stok terjamin, kirim hari ini.',
    subcopy: 'Garansi tukar 7 hari dan gratis ongkir ke seluruh Indonesia mulai Rp500.000.',
    ctaLabel: 'Lihat Promo',
    ctaTo: '/promos',
    secondaryLabel: 'Furnitur Kerja',
    secondaryTo: '/c/furniture',
    poster: '/images/home/hero-curation-poster.jpg',
    webmSrc: '/videos/home/hero-curation.webm',
    mp4Src: '/videos/home/hero-curation.mp4',
    glowLeft: 'rgba(8, 18, 41, 0.36)',
    glowRight: 'rgba(0, 102, 255, 0.26)',
    tone: 'dark-video',
  },
]
