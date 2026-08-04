import { FadeIn, FadeInDown, FadeInRight, ReduceMotion } from 'react-native-reanimated';

/**
 * Shared entrance animations.
 *
 * These were originally `.springify()` per call site, which is where the
 * wiggle came from: a spring overshoots its resting position by design, so
 * every item arrived, went past where it belonged, and settled back. One
 * element doing that is a bounce; a staggered grid of them doing it out of
 * phase is noise.
 *
 * So: timing, not spring — nothing overshoots. The drift is also cut from
 * Reanimated's 25px default to 10px, because the eye reads travel distance as
 * "how much is moving", and at 25px eight tiles at once looks like the screen
 * is assembling itself.
 *
 * Tuning lives here rather than at the call sites so the whole app keeps one
 * entrance feel and there is a single place to change it.
 */

/** Short enough to be over before it is consciously noticed. */
const DURATION = 220;
/** Gap between neighbouring items in a stagger. */
const STAGGER = 26;
/**
 * Stagger is capped: uncapped, a 20-item grid would still be animating half a
 * second after the shopper started reading it.
 */
const MAX_STEPS = 6;
/** How far an item travels before settling. */
const DRIFT = 10;

function delayFor(index: number): number {
  return Math.min(index, MAX_STEPS) * STAGGER;
}

/** Vertical entrance. The default for grids, tiles and stacked cards. */
export function enterUp(index = 0) {
  return FadeInDown.duration(DURATION)
    .delay(delayFor(index))
    .withInitialValues({ transform: [{ translateY: DRIFT }] })
    .reduceMotion(ReduceMotion.System);
}

/** Horizontal entrance, for cards arriving along a rail. */
export function enterRight(index = 0) {
  return FadeInRight.duration(DURATION)
    .delay(delayFor(index))
    .withInitialValues({ transform: [{ translateX: DRIFT }] })
    .reduceMotion(ReduceMotion.System);
}

/** Opacity only, where any movement would fight a surrounding layout change. */
export function enterFade(index = 0) {
  return FadeIn.duration(DURATION).delay(delayFor(index)).reduceMotion(ReduceMotion.System);
}
