/** Route vertical wheel gestures over single-line fields to the UI Kit form body. */
export function scrollDialogField(event: WheelEvent) {
  if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const { deltaMode, deltaY, deltaX, target } = event;
  if (!(target instanceof Element) || Math.abs(deltaY) <= Math.abs(deltaX)) return;
  const field = target.closest('.v-text-field');
  if (!field || field.matches('.v-textarea') || target.closest('.v-list, .v-menu, textarea, [contenteditable="true"]')) return;
  const body = field.closest<HTMLElement>('.adaptive-dialog > .v-card-text');
  if (!body || body.scrollHeight <= body.clientHeight) return;
  const unit = deltaMode === 1 ? parseFloat(getComputedStyle(field).lineHeight) || 16 : deltaMode === 2 ? body.clientHeight : 1;
  event.preventDefault();
  body.scrollTop += deltaY * unit;
}
