// One outline with three even-odd cutouts. Keep the glass and its highlights
// still while the eyes and mouth change shape.
const outline =
  "M-40-38Q-40-46-33-43Q0-32 33-43Q40-46 40-38C40 3 35 27 8 43Q0 48-8 43C-35 27-40 3-40-38Z";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export function maskFace(smile: number) {
  const blend = (sad: number, happy: number) => mix(sad, happy, smile);
  function eye(side: -1 | 1) {
    const x = (distance: number) => side * distance;
    return `M${x(31)} ${blend(-10, -7)}
      C${x(blend(22, 28))} ${blend(-11, -27)} ${x(14)} ${blend(-15, -27)} ${x(8)} ${blend(-24, -7)}
      C${x(blend(6, 15))} ${blend(-7, -18)} ${x(blend(16, 23))} ${blend(0, -18)} ${x(31)} ${blend(-10, -7)}Z`;
  }

  // Draw the lips together as the corners pass through a neutral expression.
  const neutral = 4 * smile * (1 - smile);
  const half = blend(22, 25) - 7 * neutral;
  const corner = blend(26, 1);
  const upper = blend(-3, 13) + 5 * neutral;
  const lower = blend(11, 37) - 7 * neutral;
  const top = blend(15, 8);
  const bottom = blend(8, 17);
  return (
    outline +
    eye(-1) +
    eye(1) +
    `M-${half} ${corner}C-${top} ${upper} ${top} ${upper} ${half} ${corner}C${bottom} ${lower} -${bottom} ${lower} -${half} ${corner}Z`
  );
}

export function expressionFrame(progress: number, swappingBack: boolean) {
  const turn = ease(Math.min(1, Math.max(0, progress)));
  const gold = swappingBack ? turn : 1 - turn;
  return { gold, violet: 1 - gold };
}

const duration = 1200;
const rest = 14000;

export function installMasks(tile: HTMLElement) {
  const masks = tile.querySelector<SVGSVGElement>(".theater-masks")!;
  const gold = masks.querySelector<SVGPathElement>(".comedy > path")!;
  const violet = masks.querySelector<SVGPathElement>(".tragedy > path")!;
  let active = false,
    reversed = false,
    frame = 0,
    lastStart = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function draw(progress: number) {
    const faces = expressionFrame(progress, reversed);
    gold.setAttribute("d", maskFace(faces.gold));
    violet.setAttribute("d", maskFace(faces.violet));
  }
  function exchange() {
    const start = performance.now();
    if (
      !active ||
      frame ||
      document.hidden ||
      start - lastStart < duration + 500
    )
      return;
    clearTimeout(timer);
    lastStart = start;
    function animate(now: number) {
      const progress = (now - start) / duration;
      draw(progress);
      if (progress < 1) frame = requestAnimationFrame(animate);
      else {
        frame = 0;
        reversed = !reversed;
        timer = setTimeout(exchange, rest);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  tile.addEventListener("pointerenter", exchange);
  tile.addEventListener("focus", exchange);
  return {
    // Let the opening bow or the return flip finish before changing faces.
    setActive(enabled: boolean, fromHighlight = false) {
      if (enabled === active) return;
      active = enabled;
      clearTimeout(timer);
      if (enabled) {
        const earliest = lastStart + (fromHighlight ? rest : duration + 500);
        timer = setTimeout(
          exchange,
          Math.ceil(Math.max(1150, earliest - performance.now())),
        );
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        draw(0);
      }
    },
    // Keep the new expressions visible before showing the next highlight.
    delayBeforeFlip() {
      return Math.max(0, lastStart + duration + 2200 - performance.now());
    },
  };
}
