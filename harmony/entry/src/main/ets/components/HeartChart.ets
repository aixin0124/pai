// 心率折线图简易组件 (基于 Canvas 绘制示意)
@Component
export struct HeartChart {
  @State data: number[] = [];
  @Prop maxPoints: number = 30;

  addPoint(v: number) {
    this.data.push(v);
    if (this.data.length > this.maxPoints) this.data.shift();
  }

  build() {
    Canvas(this.draw.bind(this))
      .width('100%')
      .height(160)
      .backgroundColor('#101820')
      .border({ width: 1, color: '#333' })
      .borderRadius(8)
  }

  private draw(ctx: CanvasRenderingContext2D) {
    const w = ctx.width;
    const h = ctx.height;
    ctx.fillStyle = '#101820';
    ctx.fillRect(0,0,w,h);
    if (this.data.length < 2) return;
    const max = Math.max(...this.data, 100);
    const min = Math.min(...this.data, 40);
    const range = Math.max(1, max - min);

    ctx.strokeStyle = '#FF4D4F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    this.data.forEach((v, i) => {
      const x = (i / (this.data.length - 1)) * (w - 10) + 5;
      const y = h - ((v - min) / range) * (h - 20) - 10;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
}
