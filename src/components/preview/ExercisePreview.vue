<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Maximize2, Monitor, RotateCcw, Smartphone, Tablet, X } from 'lucide-vue-next'
import AppTooltip from '../common/AppTooltip.vue'
import PreviewViewport from './PreviewViewport.vue'
import { compileExercise } from '../../utils/compileExercise'
const props = defineProps({ exercise: { type: Object, required: true } })
const sizes = [
  { id: 'desktop', label: '데스크톱', icon: Monitor, width: 768, height: 380 },
  { id: 'tablet', label: '태블릿', icon: Tablet, width: 580, height: 420 },
  { id: 'mobile', label: '모바일', icon: Smartphone, width: 375, height: 470 },
]
const selected = ref(sizes[0])
const key = ref(0)
const preview = ref()
function expand() {
  preview.value.removeAttribute('open')
  preview.value.showModal()
}
function collapse() {
  preview.value.close()
  preview.value.open = true
}
function handleEscape(event) {
  if (event.data?.type !== 'vueex-escape' || !preview.value?.matches(':modal')) return
  if (event.source === preview.value.querySelector('iframe')?.contentWindow) collapse()
}
onMounted(() => window.addEventListener('message', handleEscape))
onBeforeUnmount(() => window.removeEventListener('message', handleEscape))

const payload = computed(() => {
  try { return compileExercise(props.exercise.previewSource ?? props.exercise.solutions.compositionApi) }
  catch (error) { return { error: error.message } }
})
</script>
<template>
  <section class="panel preview">
    <header class="panel__header preview__header">
      <div><h2>UI 미리보기</h2><p>완성된 화면을 직접 조작해 보세요.</p></div>
      <div class="preview__actions">
        <AppTooltip label="초기화"><button class="icon-button" type="button" aria-label="미리보기 초기화" @click="key += 1"><RotateCcw :size="17" /></button></AppTooltip>
        <AppTooltip label="전체 화면"><button class="icon-button" type="button" aria-label="전체 화면으로 보기" @click="expand"><Maximize2 :size="17" /></button></AppTooltip>
      </div>
    </header>
    <div class="preview__devices" role="group" aria-label="미리보기 화면 크기">
      <button v-for="size in sizes" :key="size.id" type="button" class="button button--subtle" :aria-pressed="size.id === selected.id" @click="selected = size">
        <component :is="size.icon" :size="16" /> {{ size.label }}
      </button>
    </div>
    <dialog ref="preview" open class="modal preview__dialog" :aria-label="exercise.title + ' 미리보기'" @cancel.prevent="collapse">
      <header class="modal__header">
        <h2>{{ exercise.title }} 미리보기</h2>
        <button type="button" class="icon-button" aria-label="닫기" @click="collapse"><X :size="20" /></button>
      </header>
      <PreviewViewport :frame-key="key" :payload="payload" :allow-downloads="exercise.allowDownloads" :title="exercise.title + ' 완성 화면'"
        :width="selected.width" :height="selected.height" />
    </dialog>
  </section>
</template>
