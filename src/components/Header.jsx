export default function Header({ sign, chapter, onReset }) {
  return (
    <header className="sticky top-0 z-50 border-b border-cosmos-700/50 bg-cosmos-950/90 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <button
          onClick={onReset}
          className="flex items-center gap-2 group"
        >
          <span className="text-gold-400 text-lg">✦</span>
          <span className="font-semibold text-cosmos-50 text-sm tracking-wide group-hover:text-gold-400 transition-colors">
            Prompted by the Stars
          </span>
        </button>

        {sign && (
          <div className="flex items-center gap-2 text-xs text-cosmos-300">
            {chapter ? (
              <>
                <span className="text-gold-400">{sign.symbol}</span>
                <span>{sign.name}</span>
                <span className="text-cosmos-600">·</span>
                <span className="max-w-40 truncate">{chapter.title}</span>
              </>
            ) : (
              <>
                <span className="text-gold-400">{sign.symbol}</span>
                <span>{sign.name}</span>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
