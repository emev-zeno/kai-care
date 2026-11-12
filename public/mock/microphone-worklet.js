// Keep capture running independently of the UI thread and assistant playback.
class CatMicrophone extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(1600);
    this.offset = 0; this.phase = 0; this.total = 0; this.count = 0;
  }
  process(inputs, outputs) {
    // Maintain an active output graph without playing the microphone locally.
    for (const output of outputs) for (const channel of output) channel.fill(0);
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (const sample of channel) {
      this.total += sample; this.count++; this.phase += 16000;
      if (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        this.buffer[this.offset++] = this.total / this.count;
        this.total = 0; this.count = 0;
        if (this.offset === this.buffer.length) {
          this.port.postMessage(this.buffer, [this.buffer.buffer]);
          this.buffer = new Float32Array(1600); this.offset = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('cat-microphone', CatMicrophone);
