// utils/imageUrl.js
// Resolves a profileImage value to a fully-qualified URL.
// Handles three cases:
//   1. Already absolute (Google OAuth picture, external CDN) → use as-is
//   2. Relative server path (/uploads/profiles/...)         → prefix with server URL
//   3. Empty / null                                          → return null

import { SERVER_URL } from '../config/network';

export const resolveImageUrl = (src) => {
  if (!src || src.trim() === '') return null;
  if (src.startsWith('blob:') || src.startsWith('data:image/') || src.startsWith('http://') || src.startsWith('https://')) return src;
  return `${SERVER_URL}${src}`;
};
