import type { ConfirmBody, Mistake } from '#shared/types'
import { countFillers } from '#shared/utils/kpi'
import { parseStoredAiJson } from '#shared/utils/pasted'
import { toPatternKey } from '#shared/utils/patternKey'
import { assessIssue, quoteExists } from '#shared/utils/quote'
import type { AttemptDetail } from '~/api/attemptApi'

export interface EditableIssue {
    index: number
    quote: string
    correction: string
    reasonVi: string
    category: string
    patternKey: string
    labelVi: string
    checked: boolean
    matched: boolean
    tooLong: boolean
    manual: boolean
    /** N9: overlaps a spot you marked before seeing the AI suggestions. */
    selfFound: boolean
}

/** Manual issues start here to avoid clashing with AI indexes. */
const MANUAL_INDEX_BASE = 1000

/**
 * Review screen state. Only matched, non-rewrite issues are pre-checked, unless the
 * "no pre-check" setting (N9) starts every AI issue unchecked.
 */
export const useReviewForm = (
    detail: AttemptDetail,
    known: Mistake[],
    opts: { noPrecheck?: boolean } = {},
) => {
    const { attempt } = detail
    const ai = parseStoredAiJson(attempt.aiJson, attempt.kind, attempt.source)
    const source = attempt.textOrTranscript ?? ''
    const knownByKey = new Map(known.map((m) => [m.patternKey, m]))

    const transcript = ref(source)
    const selfRating = ref<number | null>(null)
    const fillerCount = ref<number | null>(
        attempt.kind === 'speaking' ? countFillers(source) : null,
    )

    const issues = ref<EditableIssue[]>(
        (ai?.issues ?? []).map((it, index) => {
            const key = toPatternKey(it.pattern_key_suggestion || it.category)
            const existing = knownByKey.get(key)
            const a = assessIssue(source, it.original_quote)
            return {
                index,
                quote: it.original_quote,
                correction: it.suggested_correction,
                reasonVi: it.reason_vi,
                category: it.category,
                patternKey: key,
                labelVi: existing?.labelVi ?? it.reason_vi.slice(0, 120),
                checked: opts.noPrecheck ? false : a.defaultChecked,
                matched: a.matched,
                tooLong: a.tooLong,
                manual: false,
                selfFound: false,
            }
        }),
    )

    /** Re-match quotes on transcript edits without changing checkboxes. */
    watch(transcript, (text) => {
        for (const it of issues.value) it.matched = quoteExists(text, it.quote)
    })

    /** N9: spots marked in the self-find step; null when the step was skipped. */
    const selfMarkedCount = ref<number | null>(null)

    /**
     * Add a user issue. A spot you marked that no AI issue covers comes in prefilled and
     * unchecked: it still needs a correction and a pattern before it can be kept.
     */
    const addManual = (prefill: { quote?: string; selfFound?: boolean } = {}) => {
        const next = Math.max(MANUAL_INDEX_BASE - 1, ...issues.value.map((i) => i.index)) + 1
        issues.value.push({
            index: next,
            quote: prefill.quote ?? '',
            correction: '',
            reasonVi: prefill.selfFound ? 'Bạn tự đánh dấu, AI không nêu' : 'Tự thêm',
            category: 'other',
            patternKey: '',
            labelVi: '',
            checked: !prefill.selfFound,
            matched: true,
            tooLong: false,
            manual: true,
            selfFound: !!prefill.selfFound,
        })
    }

    const removeIssue = (index: number) => {
        issues.value = issues.value.filter((i) => i.index !== index)
    }

    const checked = computed(() => issues.value.filter((i) => i.checked))

    const validationError = computed(() => {
        const bad = checked.value.find((i) => !i.quote.trim() || !i.patternKey.trim())
        // Position in the list, not issue_index: manual issues start at 1000.
        return bad ? `Lỗi #${issues.value.indexOf(bad) + 1} cần có đoạn sai và kiểu lỗi` : null
    })

    const toBody = (): ConfirmBody => ({
        finalTranscript: attempt.kind === 'speaking' ? transcript.value : undefined,
        selfRating: selfRating.value,
        fillerCount: fillerCount.value,
        selfMarkedCount: selfMarkedCount.value,
        issues: checked.value.map((i) => ({
            issueIndex: i.index,
            originalQuote: i.quote.trim(),
            correction: i.correction.trim(),
            patternKey: i.patternKey,
            labelVi: i.labelVi.trim(),
            category: i.category,
            selfFound: i.selfFound,
        })),
    })

    return {
        ai,
        transcript,
        selfRating,
        fillerCount,
        selfMarkedCount,
        issues,
        checked,
        validationError,
        addManual,
        removeIssue,
        toBody,
    }
}
