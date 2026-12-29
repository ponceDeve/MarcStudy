import { useEffect, useRef } from "react";
// Función simple para confeti sin librería externa, explota desde el centro
function crearConfeti() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
    z-index: 10000;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const particulas = [];
  const centroX = canvas.width / 2;
  const centroY = canvas.height / 2;
  // Crear particulas que explotan desde el centro en todas direcciones
  for (let i = 0; i < 35; i++) {
    const angulo = Math.random() * Math.PI * 2;
    const velocidad = Math.random() * 6 + 3;
    particulas.push({
      x: centroX,
      y: centroY,
      vx: Math.cos(angulo) * velocidad,
      vy: Math.sin(angulo) * velocidad,
      size: Math.random() * 4 + 4,
      color: ["#527A9B", "#78958A", "#D6B875", "#8FADC4", "#B8C9BF"][
        Math.floor(Math.random() * 5)
      ],
    });
  }
  let frameCount = 0;
  const maxFrames = 90; // 1.5 segundos a 60fps
  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particulas.forEach((p) => {
      p.y += p.vy;
      p.x += p.vx;
      p.vy += 0.25; // gravedad
      p.vx *= 0.98; // fricción del aire
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    frameCount++;
    if (frameCount < maxFrames) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  };
  animate();
}
export default function CongratulationsAlert({
  visible,
  onClose,
}) {
  // onClose cambia en cada render: se guarda aparte para que el confeti
  // se lance una sola vez.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      crearConfeti();
      const timer = setTimeout(() => {
        onCloseRef.current?.();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible]);
  if (!visible) return null;
  return (
    <div className="congratulations-alert">
      <i className="fa-solid fa-circle-check congratulations-icon"></i>
      <div>
        <h2 className="congratulations-title">¡Excelente!</h2>
        <p className="congratulations-text">
          Has completado el tema
        </p>
      </div>
    </div>
  );
}