import { useCollisionAvoidance } from "./useCollisionAvoidance";

interface Options {
  active: boolean;
  triggerKey: string;
}

/**
 * Backward-compatible alias for older chapter/player code.
 * New work should use useCollisionAvoidance and data-collision-* attributes.
 */
export function useCaptionAvoidance(options: Options) {
  useCollisionAvoidance(options);
}
