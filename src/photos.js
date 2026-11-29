import Dexie from 'dexie'

// Фото хранятся только на устройстве (IndexedDB), на сервер не уходят
const db = new Dexie('fitapp')
db.version(1).stores({ photos: '++id, dateKey, createdAt' })

export async function addPhoto(blob, dateKey) {
  return db.photos.add({ blob, dateKey, createdAt: Date.now() })
}

// Новые фото первыми
export async function listPhotos() {
  const all = await db.photos.orderBy('createdAt').toArray()
  return all.reverse()
}

export async function deletePhoto(id) {
  return db.photos.delete(id)
}

// Уменьшаем фото, чтобы не занимать много места
export function resizeImage(file, max = 1000) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('blob'))),
        'image/jpeg',
        0.82
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('img'))
    }
    img.src = url
  })
}
