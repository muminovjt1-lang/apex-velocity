import { input } from "./physics";
export const keys = new Set<string>();
export function controls(dead: number, pad?: Gamepad | null) {
  const held = (...k: string[]) => Number(k.some((x) => keys.has(x)));
  const btn = (i: number) => pad?.buttons[i]?.value || 0;
  const a = pad?.axes[0] || 0;
  return {
    ...input(),
    gas: held("KeyW", "ArrowUp") || btn(7),
    brake: held("KeyS", "ArrowDown") || btn(6),
    steer:
      held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft") ||
      (Math.abs(a) > dead / 100 ? a : 0),
    nitro: !!(held("ShiftLeft", "ShiftRight") || btn(0)),
    slide: !!(held("Space") || btn(1)),
    rear: !!(held("KeyB") || btn(4)),
  };
}
