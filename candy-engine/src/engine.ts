import { candyWorld } from './ui/candyWorld';
import { setLyricFontFamily } from './ui/lyricFont';

export function createCandyEngine(
  host: HTMLElement,
  options: { onContextLost?: () => void } = {},
) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(canvas);
  const world = candyWorld(canvas);
  const lost = (event: Event) => {
    event.preventDefault();
    try { options.onContextLost?.(); } catch { /* 回调自己处理 */ }
  };
  canvas.addEventListener('webglcontextlost', lost);
  return {
    canvas,
    resize: (w: number, h: number) => world.resize(w, h),
    draw: world.draw,
    clear: world.clear,
    setFont: (family: string) => {
      try { setLyricFontFamily(family); } catch { /* 保留内置字体栈 */ }
    },
    dispose: () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      world.dispose();
    },
  };
}
