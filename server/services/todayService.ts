import { eq, gte } from 'drizzle-orm'
import type { AttemptKind } from '#shared/types'
import { useDb, schema } from '../db'
import { geminiDailyLimit, geminiUsedToday } from '../utils/quota'
import { geminiModel } from './geminiService'
import { getStreak } from './streakService'
import { countDue } from './cardService'
import { getBenchmarkStatus } from './statsService'
import { dayKey, dayStart, weekStart } from '#shared/utils/streak'

/**
 * Rough size of the JSON export (bytes), from column lengths instead of building the export.
 * Per-row constants cover keys and short fields; x1.1 covers JSON escaping of ai_json.
 */
export const estimateBackupBytes = async () => {
    const bytes = (col: string) => `coalesce(length(cast(${col} as blob)), 0)`
    const res = await useDb().$client.execute(
        `SELECT
          (SELECT coalesce(sum(${bytes('ai_json')} + ${bytes('text_or_transcript')}
                 + ${bytes('final_transcript')} + ${bytes('error')} + 500), 0) FROM attempts)
        + (SELECT coalesce(sum(${bytes('label_vi')} + ${bytes('example_wrong')}
                 + ${bytes('example_right')} + 300), 0) FROM mistakes)
        + (SELECT coalesce(sum(${bytes('original_quote')} + ${bytes('correction')} + 200), 0)
                 FROM mistake_hits)
        + (SELECT coalesce(sum(${bytes('title')} + ${bytes('prompt')} + 150), 0) FROM topics)
        + (SELECT count(*) * 330 FROM cards)
        + (SELECT count(*) * 380 FROM review_logs)
        + (SELECT coalesce(sum(${bytes('card_ids')} + 100), 0) FROM quizzes)
        + (SELECT coalesce(sum(${bytes('note')} + 150), 0) FROM checkins)
          AS n`,
    )
    return Math.round(Number(res.rows[0]?.n ?? 0) * 1.1)
}

/**
 * Data for the Today screen.
 * @param from start of today in app time (ms)
 * @param day day index for topic rotation
 */
export const getTodaySummary = async (from: number, day: number, includeCheckins = true) => {
    const db = useDb()

    const topics = await db
        .select()
        .from(schema.topics)
        .where(eq(schema.topics.active, true))
        .orderBy(schema.topics.id)
    const pick = (kind: AttemptKind) => {
        const list = topics.filter((t) => t.kind === kind)
        return list.length ? list[day % list.length]! : null
    }

    const todays = await db
        .select({ kind: schema.attempts.kind, status: schema.attempts.status })
        .from(schema.attempts)
        .where(gte(schema.attempts.createdAt, from))
    const done = (kind: AttemptKind) =>
        todays.filter((a) => a.kind === kind && a.status === 'confirmed').length

    const focus = await db.query.mistakes.findFirst({ where: eq(schema.mistakes.isFocus, true) })
    const pendingReview = await db
        .select({ id: schema.attempts.id, kind: schema.attempts.kind })
        .from(schema.attempts)
        .where(eq(schema.attempts.status, 'needs_review'))

    return {
        speakingTopic: pick('speaking'),
        writingTopic: pick('writing'),
        done: { speaking: done('speaking'), writing: done('writing') },
        submittedToday: todays.length,
        focus: focus ?? null,
        pendingReview,
        // Rejected calls still bump the counter; never show more than the cap.
        geminiUsedToday: Math.min(await geminiUsedToday(), geminiDailyLimit()),
        geminiDailyLimit: geminiDailyLimit(),
        model: geminiModel(),
        backupBytes: await estimateBackupBytes(),
        streak: await getStreak(includeCheckins),
        dueCards: await countDue(),
        /** N7: monthly benchmark per kind. */
        benchmark: await getBenchmarkStatus(),
        /** N6: a quiz was finished since Monday (app time). */
        quizDoneThisWeek: !!(await db.query.quizzes.findFirst({
            where: gte(schema.quizzes.finishedAt, dayStart(weekStart(dayKey(Date.now())))),
        })),
    }
}
