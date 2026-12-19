type Frame = [number, number, number];
export class Ghost {
  private tape: Frame[] = [];
  private replay: Frame[] = [];
  constructor(
    private id: string,
    private best: number,
  ) {
    try {
      const data = JSON.parse(localStorage.getItem(id) || "null");
      if (
        data?.best === best &&
        Array.isArray(data.frames) &&
        data.frames.length <= 6000 &&
        data.frames.every(
          (f: Frame) =>
            Array.isArray(f) && f.length === 3 && f.every(Number.isFinite),
        )
      )
        this.replay = data.frames;
    } catch {}
  }
  record(time: number, d: number, x: number, angle: number) {
    if (this.tape.length < 6000 && this.tape.length <= Math.floor(time * 10))
      this.tape.push([d, x, angle]);
  }
  complete(time: number) {
    if ((!this.best || time < this.best) && time < 600) {
      this.best = time;
      this.replay = this.tape;
      try {
        localStorage.setItem(
          this.id,
          JSON.stringify({ best: time, frames: this.tape }),
        );
      } catch {}
    }
    this.tape = [];
  }
  pose(time: number) {
    const index = Math.floor(time * 10),
      a = this.replay[index],
      b = this.replay[index + 1];
    if (a && b) return a.map((v, k) => v + (b[k] - v) * (time * 10 - index));
  }
}
