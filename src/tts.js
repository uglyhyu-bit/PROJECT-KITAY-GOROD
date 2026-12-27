// Engine: tiny-voca-ru browser ONNX, first-load cached locally.
let worker = null;
let audioContext = null;
let readyPromise = null;
let statusHandler = () => {};
let voices = { female: 0, male: 1 };
let nextId = 0;
const pending = new Map();
let currentSource = null;

export function initTTS(onStatus) {
  if (typeof onStatus === "function") statusHandler = onStatus;
  if (readyPromise) return readyPromise;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return Promise.reject(new Error("Браузер не поддерживает Web Audio"));
  audioContext = new AudioContextClass();
  worker = new Worker(new URL("../tts/worker.js", import.meta.url));
  readyPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Превышено время загрузки голосовой модели")), 180000);
    worker.onmessage = async ({ data }) => {
      if (data.type === "status") {
        statusHandler(data.progress == null ? data.text : data.text + " · " + Math.round(data.progress * 100) + "%");
        return;
      }
      if (data.type === "ready") {
        clearTimeout(timeout);
        const list = (data.voices || []).map(v => String(v).toUpperCase());
        voices.female = Math.max(0, list.indexOf("F"));
        voices.male = Math.max(0, list.indexOf("M"));
        try { await audioContext.resume(); } catch (_) {}
        statusHandler("Голоса готовы");
        resolve(true);
        return;
      }
      if (data.type === "error") {
        const job = pending.get(data.id);
        if (job) {
          pending.delete(data.id);
          job.reject(new Error(data.message || "Ошибка синтеза речи"));
        } else if (readyPromise) {
          clearTimeout(timeout);
          reject(new Error(data.message || "Не удалось загрузить голосовую модель"));
        }
        return;
      }
      if (data.type === "done") {
        const job = pending.get(data.id);
        if (!job) return;
        pending.delete(data.id);
        try {
          const samples = new Float32Array(data.audio);
          const buffer = audioContext.createBuffer(1, samples.length, data.sampleRate);
          buffer.copyToChannel(samples, 0);
          const source = audioContext.createBufferSource();
          source.buffer = buffer;
          source.connect(audioContext.destination);
          currentSource = source;
          source.onended = () => {
            if (currentSource === source) currentSource = null;
            job.resolve();
          };
          await audioContext.resume();
          source.start();
        } catch (error) {
          job.reject(error);
        }
      }
    };
    worker.onerror = event => {
      clearTimeout(timeout);
      reject(new Error(event.message || "Ошибка голосового движка"));
    };
    worker.postMessage({ type: "load" });
  });
  return readyPromise;
}

export async function sayTTS(text, profile = "female", speed = 1) {
  await initTTS();
  if (audioContext.state !== "running") await audioContext.resume();
  const id = ++nextId;
  const voice = profile === "male" ? voices.male : voices.female;
  const pitchShift = profile === "female_alt" ? 0.035 : 0;
  const pitchRange = profile === "female_alt" ? 1.08 : 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({
      type: "speak", id, text, voice,
      speed: Math.max(0.82, Math.min(1.12, speed)),
      pitchShift, pitchRange
    });
  });
}

export function stopTTS() {
  if (currentSource) {
    try { currentSource.stop(); } catch (_) {}
    currentSource = null;
  }
}
