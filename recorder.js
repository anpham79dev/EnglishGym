// Ghi âm. Cứ 5 giây lưu tạm một lần, nên lỡ tắt web vẫn lấy lại được phần đã nói.
const DANG = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm', '']
const LOI = {
    NotAllowedError: 'Micro đang bị chặn. Mở cài đặt trang web và cho phép micro.',
    NotFoundError: 'Không tìm thấy micro.',
}

export async function ghiAm({ toiDa, moiGiay, luuTam, xong }) {
    if (!window.MediaRecorder || !navigator.mediaDevices) throw new Error('Trình duyệt này không ghi âm được.')
    const mic = await navigator.mediaDevices
        .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
        .catch((e) => {
            throw new Error(LOI[e.name] ?? `Không mở được micro (${e.name}).`)
        })
    const mimeType = DANG.find((d) => !d || MediaRecorder.isTypeSupported(d))
    const may = new MediaRecorder(mic, { ...(mimeType && { mimeType }), audioBitsPerSecond: 32000 })
    const manh = []
    const bat = Date.now()
    const giay = () => Math.min(toiDa, (Date.now() - bat) / 1000)
    // Bỏ phần ";codecs=" vì bảng Chia sẻ chỉ nhận kiểu gốc.
    const gop = () => new Blob(manh, { type: (may.mimeType || 'audio/webm').split(';')[0] })
    const dung = () => may.state !== 'inactive' && may.stop()
    // Đo độ to để vẽ dải nói, nhìn là biết micro có nghe được không.
    const ctx = window.AudioContext && new AudioContext()
    const loc = ctx?.createAnalyser()
    if (loc) ctx.createMediaStreamSource(mic).connect(loc)
    const mau = new Uint8Array(loc?.fftSize ?? 0).fill(128)
    const doTo = () => {
        loc?.getByteTimeDomainData(mau)
        return Math.min(1, mau.reduce((m, x) => Math.max(m, Math.abs(x - 128)), 0) / 90)
    }
    const nhip = setInterval(() => {
        moiGiay(giay(), doTo())
        if (giay() >= toiDa) dung()
    }, 100)
    may.ondataavailable = (e) => {
        if (e.data.size) manh.push(e.data)
        if (manh.length % 5 === 0 && may.state === 'recording') luuTam(gop(), giay())
    }
    may.onstop = () => {
        clearInterval(nhip)
        ctx?.close()
        mic.getTracks().forEach((t) => t.stop())
        xong(gop(), Math.round(giay()))
    }
    may.start(1000)
    return dung
}

export const fileAm = (blob, ten) =>
    new File([blob], ten + (blob.type.includes('mp4') ? '.m4a' : '.weba'), { type: blob.type })
