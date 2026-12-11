import { useEffect } from "react";

/**
 * Opens a manual popover when it mounts and dismisses it on Escape or on a
 * click anywhere outside it.
 *
 * The popover is manual: an automatic one is closed by any other popover
 * opening, such as a toast, and would be gone unseen. The browser does not
 * report a click on the veil to the popover itself, it goes to the page below,
 * so it is caught on the document and kept from reaching what is under it.
 */
function useDismissiblePopover(popover, onDismiss) {
  useEffect(() => {
    const element = popover.current;

    element.showPopover?.();
    element.querySelector("button").focus();

    const onKeyDown = (event) => event.key === "Escape" && onDismiss();
    const onClickOutside = (event) => {
      if (element.contains(event.target)) return;

      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClickOutside, true);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClickOutside, true);
    };
  }, []);
}

export { useDismissiblePopover };
