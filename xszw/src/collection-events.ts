export const COLLECTIONS_CHANGED = 'studio:collections-changed'
export function collectionsChanged() { window.dispatchEvent(new Event(COLLECTIONS_CHANGED)) }
