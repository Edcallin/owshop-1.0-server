/**
 * Проверка URL картинки перед вставкой в <img src>.
 *
 * Разрешены только: путь внутри сайта, https-ссылка и data-URL с картинкой.
 * Схемы javascript:, vbscript:, file:, blob: с HTML и прочее отбрасываются —
 * иначе админ (или тот, кто подменил localStorage) может подсунуть опасный URL.
 */
const IMAGE_DATA = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i
const RELATIVE = /^(\.{0,2}\/)?[A-Za-z0-9._~\-/]+\.(jpe?g|png|webp|gif|svg|avif)$/i
const HTTPS = /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?\/[A-Za-z0-9._~%\-/?!&=+]*$/i

export const FALLBACK_IMAGE = 'products/p1.jpg'

export function safeImageSrc(value: string): string {
  const v = (value ?? '').trim()
  if (!v) return FALLBACK_IMAGE
  if (IMAGE_DATA.test(v)) return v
  if (RELATIVE.test(v)) return v
  if (HTTPS.test(v)) return v
  return FALLBACK_IMAGE
}

export const isSafeImageSrc = (value: string): boolean => {
  const v = (value ?? '').trim()
  return IMAGE_DATA.test(v) || RELATIVE.test(v) || HTTPS.test(v)
}
