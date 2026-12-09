// Pointer-based reordering for the editor lists. Mouse, pen and finger all take the same
// path, because the drag never leaves pointer events; the handle is also a real button, so
// a keyboard can move an item with the arrow keys.

/**
 * @param {HTMLElement} list      container whose direct children are the items
 * @param {string} itemSelector   selector for one item
 * @param {object} handlers       { onDrop(item), onKeyMove(item, delta) }
 */
export function enableReorder(list, itemSelector, { onDrop, onKeyMove }) {
  let drag = null;

  list.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.drag');
    if (!handle || !list.contains(handle)) return;
    const item = handle.closest(itemSelector);
    if (!item) return;
    event.preventDefault();
    handle.setPointerCapture?.(event.pointerId);
    item.classList.add('is-dragging');
    drag = { item, handle, pointerId: event.pointerId };
  });

  list.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const over = under ? under.closest(itemSelector) : null;
    if (!over || over === drag.item || over.parentElement !== list) return;
    const box = over.getBoundingClientRect();
    const after = event.clientY > box.top + box.height / 2;
    list.insertBefore(drag.item, after ? over.nextSibling : over);
  });

  const finish = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { item } = drag;
    drag = null;
    item.classList.remove('is-dragging');
    onDrop(item);
  };
  list.addEventListener('pointerup', finish);
  list.addEventListener('pointercancel', finish);

  list.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const handle = event.target.closest('.drag');
    if (!handle) return;
    const item = handle.closest(itemSelector);
    if (!item) return;
    event.preventDefault();
    onKeyMove(item, event.key === 'ArrowUp' ? -1 : 1);
  });
}

/** Moves `item` to its position among the list's items; returns the new index. */
export function indexOfItem(list, item, itemSelector) {
  return [...list.querySelectorAll(itemSelector)].indexOf(item);
}
