// Ghi âm. Cứ 5 giây lưu tạm một lần, nên lỡ tắt web vẫn lấy lại được phần đã nói.
const FORMATS = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm', '']
const ERRORS = {
    NotAllowedError: 'Micro đang bị chặn. Mở cài đặt trang web và cho phép micro.',
    NotFoundError: 'Không tìm thấy micro.',
}

export async function recordAudio({ maxSeconds, onTick, onAutosave, onDone }) {
    if (!window.MediaRecorder || !navigator.mediaDevices) throw new Error('Trình duyệt này không ghi âm được.')
    const mic = await navigator.mediaDevices
        .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        .catch((e) => {
            throw new Error(ERRORS[e.name] ?? `Không mở được micro (${e.name}).`)
        })
    const mimeType = FORMATS.find((d) => !d || MediaRecorder.isTypeSupported(d))
    const recorder = new MediaRecorder(mic, { ...(mimeType && { mimeType }), audioBitsPerSecond: 32000 })
    const chunks = []
    const startedAt = Date.now()
    const elapsed = () => Math.min(maxSeconds, (Date.now() - startedAt) / 1000)
    // Bỏ phần ";codecs=" vì bảng Chia sẻ chỉ nhận kiểu gốc.
    const mergeChunks = () => new Blob(chunks, { type: (recorder.mimeType || 'audio/webm').split(';')[0] })
    const stop = () => recorder.state !== 'inactive' && recorder.stop()
    // Đo độ to để vẽ dải nói, nhìn là biết micro có nghe được không.
    const ctx = window.AudioContext && new AudioContext()
    const analyser = ctx?.createAnalyser()
    if (analyser) ctx.createMediaStreamSource(mic).connect(analyser)
    const samples = new Uint8Array(analyser?.fftSize ?? 0).fill(128)
    const loudness = () => {
        analyser?.getByteTimeDomainData(samples)
        return Math.min(1, samples.reduce((m, x) => Math.max(m, Math.abs(x - 128)), 0) / 90)
    }
    const timer = setInterval(() => {
        onTick(elapsed(), loudness())
        if (elapsed() >= maxSeconds) stop()
    }, 100)
    recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
        if (chunks.length % 5 === 0 && recorder.state === 'recording') onAutosave(mergeChunks(), elapsed())
    }
    recorder.onstop = () => {
        clearInterval(timer)
        ctx?.close()
        mic.getTracks().forEach((t) => t.stop())
        onDone(mergeChunks(), Math.round(elapsed()))
    }
    recorder.start(1000)
    return stop
}

export const audioFile = (blob, name) =>
    new File([blob], name + (blob.type.includes('mp4') ? '.m4a' : '.weba'), { type: blob.type })
