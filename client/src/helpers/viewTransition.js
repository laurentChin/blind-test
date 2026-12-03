import { flushSync } from "react-dom";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Runs `update` — a React state change or a navigation — in a view
 * transition, so that elements sharing a `view-transition-name` before and
 * after it move from one place to the other.
 *
 * `name` is set as `data-view-transition` on the root for as long as the
 * transition lasts, which scopes the stylesheets' names and animations to
 * this transition alone. The update is flushed synchronously: the browser
 * takes the new snapshot as soon as the callback returns.
 *
 * Without view transitions, or when the user asks for reduced motion, the
 * update simply runs.
 */
const runViewTransition = (name, update) => {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }

  const root = document.documentElement;
  root.dataset.viewTransition = name;

  const transition = document.startViewTransition(() => flushSync(update));
  transition.finished.finally(() => {
    // A transition started meanwhile owns the attribute now.
    if (root.dataset.viewTransition === name) {
      delete root.dataset.viewTransition;
    }
  });
};

export { runViewTransition };
