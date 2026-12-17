<script setup>
import { shallowRef } from 'vue'
import { sandboxDocument } from '../../utils/sandbox'

const props = defineProps({ payload: Object, allowDownloads: Boolean, title: { type: String, required: true } })
const frame = shallowRef()
function initialize() {
  frame.value?.contentWindow?.postMessage({ ...props.payload, type: 'vueex-run' }, '*')
}
</script>

<template>
  <!-- Vue의 submit 이벤트를 허용하고 실제 전송은 sandboxDocument의 form-action 'none'으로 차단합니다. -->
  <iframe ref="frame" class="sandbox-frame" :title="title" :srcdoc="sandboxDocument"
    :sandbox="allowDownloads ? 'allow-scripts allow-forms allow-downloads' : 'allow-scripts allow-forms'" referrerpolicy="no-referrer" @load="initialize" />
</template>
