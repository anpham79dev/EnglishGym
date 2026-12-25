<script setup lang="ts">
import { segmentText } from '#shared/utils/quote'

/** Highlights matched quotes only; never renders AI text as HTML. */
const props = defineProps<{
    text: string
    issues: { index: number; quote: string; checked: boolean }[]
}>()

const segments = computed(() =>
    segmentText(
        props.text,
        props.issues.map((i) => ({ index: i.index, quote: i.quote })),
    ),
)
const checkedOf = (idx: number | null) =>
    props.issues.find((i) => i.index === idx)?.checked ?? false
/** Number shown to the user: list position, since manual issues have issue_index 1000+. */
const numberOf = (idx: number) => props.issues.findIndex((i) => i.index === idx) + 1
</script>

<template>
    <p class="prewrap leading-relaxed">
        <template
            v-for="(s, i) in segments"
            :key="i"
        >
            <mark
                v-if="s.issueIndex !== null"
                :class="{ off: !checkedOf(s.issueIndex) }"
                :title="`Lỗi #${numberOf(s.issueIndex)}`"
            >
                {{ s.text }}
                <sup class="font-semibold text-warning">{{ numberOf(s.issueIndex) }}</sup>
            </mark>
            <template v-else>{{ s.text }}</template>
        </template>
    </p>
</template>
