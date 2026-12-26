
const CardGraphics = {
  WIDTH: 800,
  HEIGHT: 600,

  render(canvas, commands) {
    canvas.width = this.WIDTH;
    canvas.height = this.HEIGHT;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const command of commands) {
      this.draw(ctx, command);
    }
  },

  draw(ctx, command) {
    const { type, args } = command;

    switch (type) {

      case "background": {
        const [color] = args;

        ctx.fillStyle = color;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        break;
      }

      case "circle": {
        const [x, y, radius, color] = args;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        break;
      }

      case "rectangle": {
        const [x, y, width, height, color] = args;

        ctx.fillStyle = color;
        ctx.fillRect(x, y, width, height);
        break;
      }

      case "triangle": {
        const [x, y, width, height, color] = args;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - width / 2, y + height);
        ctx.lineTo(x + width / 2, y + height);
        ctx.closePath();

        ctx.fillStyle = color;
        ctx.fill();
        break;
      }

      case "line": {
        const [x1, y1, x2, y2, color, width = 1] = args;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);

        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.stroke();
        break;
      }

      case "ellipse": {
        const [x, y, width, height, color] = args;

        ctx.beginPath();
        ctx.ellipse(
          x, y,
          width / 2,
          height / 2,
          0, 0, Math.PI * 2
        );

        ctx.fillStyle = color;
        ctx.fill();
        break;
      }

      case "polygon": {
        const [points, color] = args;

        if (points.length < 3) break;

        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);

        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i][0], points[i][1]);
        }

        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        break;
      }

      case "text": {
        const [x, y, message, size, color] = args;

        ctx.font = size + "px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = color;
        ctx.fillText(message, x, y);
        break;
      }

      default:
        throw new Error("Неизвестная команда: " + type);
    }
  }
};
