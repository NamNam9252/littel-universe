export function HerGarden({onContinue}: {onContinue: () => void}) {
  const src = `${import.meta.env.BASE_URL}her-garden/index.html?reel&code`
  return (
    <div className="her-garden-wrap">
      <iframe
        src={src}
        title="Her Garden"
        className="her-garden-frame"
        allow="autoplay"
      />
      <button className="btn her-garden-next" onClick={onContinue}>
        Final Message ›
      </button>
    </div>
  )
}
