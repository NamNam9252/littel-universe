import type {Memory} from '../../config/memories'
// Never autoplays; the file is only requested when the viewer opens.
export function VideoViewer({m}: {m: Memory}) {
  return <video src={m.src} poster={m.poster} controls playsInline preload="metadata"/>
}
