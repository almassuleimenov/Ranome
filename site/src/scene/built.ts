import type { WebGLRenderer } from "three";

/**
 * Ждёт, пока видеокарта соберёт все программы сцены, не останавливая страницу.
 * renderer.compileAsync проверяет только текущую программу материала: если сцена в это время рисуется,
 * текущей снова становится старая, ожидание кончается раньше срока, и первый кадр с новой программой замирает.
 */
export function built(renderer: WebGLRenderer, stop: () => boolean) {
  const gl = renderer.getContext();
  if (!gl.getExtension("KHR_parallel_shader_compile")) return Promise.resolve();
  return new Promise<void>((done) => {
    const look = () => {
      if (stop()) return done();
      const all = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
      if (all.every((p) => p.isReady())) done(); else setTimeout(look, 30);
    };
    setTimeout(look, 30);
  });
}
