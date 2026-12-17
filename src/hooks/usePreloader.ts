import {useEffect, useState} from 'react'
// Real progress: each image/font counts when it loads, fails, or times out, so the loader never sticks.
export function usePreloader(urls: string[], timeout = 9000) {
  const [loaded, setLoaded] = useState(0)
  const total = urls.length + 1
  useEffect(() => {
    let alive = true, n = 0
    const bump = () => { if (alive) setLoaded(++n) }
    const imgs = urls.map((u) => {
      const i = new Image(); let d = false
      const fin = () => { if (!d) { d = true; bump() } }
      i.onload = fin; i.onerror = fin; setTimeout(fin, timeout); i.src = u
      return i
    })
    Promise.race([document.fonts.load('800 1em "Baloo 2"'), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}).then(bump)
    return () => { alive = false; imgs.forEach((i) => { i.onload = null; i.onerror = null }) }
  }, [])
  return {progress: Math.min(1, loaded / total), done: loaded >= total}
}
