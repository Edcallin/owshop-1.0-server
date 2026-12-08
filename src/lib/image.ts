/**
 * Подготовка фото товара к хранению в браузере: сжимаем и уменьшаем картинку,
 * иначе dataURL не влезет в localStorage. Возвращает JPEG в base64.
 */
export async function fileToImageData(file: File, maxSize = 900): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-an-image')
  if (file.size > 12 * 1024 * 1024) throw new Error('too-large')

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('read-failed'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('decode-failed'))
    image.src = dataUrl
  })

  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl

  // Белая подложка: иначе прозрачный PNG станет чёрным в JPEG
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  return canvas.toDataURL('image/jpeg', 0.82)
}
