<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'

const props = defineProps<{
  primaryColor: string
  secondaryColor: string
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

function paintGlow() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  // Gradasi kiri (obsidian / aksen halus) dan kanan (warna hangat / spotlight slide aktif)
  const leftGrad = ctx.createRadialGradient(
    width * 0.22,
    height * 0.45,
    2,
    width * 0.22,
    height * 0.45,
    width * 0.48,
  )
  leftGrad.addColorStop(0, props.primaryColor)
  leftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')

  const rightGrad = ctx.createRadialGradient(
    width * 0.78,
    height * 0.48,
    2,
    width * 0.78,
    height * 0.48,
    width * 0.46,
  )
  rightGrad.addColorStop(0, props.secondaryColor)
  rightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')

  ctx.fillStyle = leftGrad
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = rightGrad
  ctx.fillRect(0, 0, width, height)
}

onMounted(() => {
  paintGlow()
})

watch(
  () => [props.primaryColor, props.secondaryColor],
  () => {
    paintGlow()
  },
)
</script>

<template>
  <!-- Buffer internal 96x36 yang direntangkan CSS memberi aura cahaya halus hampir tanpa beban GPU -->
  <canvas
    ref="canvasRef"
    width="96"
    height="36"
    aria-hidden="true"
    class="pointer-events-none hidden md:block absolute -inset-x-10 -inset-y-6 w-[calc(100%+5rem)] h-[calc(100%+3rem)] -z-10 opacity-45 dark:opacity-55 transition-opacity duration-500 blur-xl"
  />
</template>
