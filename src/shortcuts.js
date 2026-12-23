// Checkboxes don't count as typing: one keeps focus right after you select an email.
const isTyping = ({ tagName, type, isContentEditable }) =>
  isContentEditable ||
  tagName === 'TEXTAREA' ||
  tagName === 'SELECT' ||
  (tagName === 'INPUT' && type !== 'checkbox');

// The pressed key in lower case, or null if the press is not meant as a shortcut.
export const shortcutKey = (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isTyping(event.target)) {
    return null;
  }
  return event.key.toLowerCase();
};
