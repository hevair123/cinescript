import { CHAPTERS } from '../prompts/signs'

export default function ChapterPicker({ sign, onSelect, onBack }) {
  return (
    <div className="flex-1 px-4 py-10 max-w-5xl mx-auto w-full">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">{sign.symbol}</div>
        <h2 className="text-xl font-semibold text-cosmos-50 mb-1">
          Coach {sign.name}
        </h2>
        <p className="text-cosmos-300 text-sm">
          What do you want to work on today?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {CHAPTERS.map((chapter) => (
          <button
            key={chapter.id}
            onClick={() => onSelect(chapter)}
            className="group flex items-center gap-3 rounded-xl border border-cosmos-700/50 bg-cosmos-800/40 p-4 text-left hover:border-gold-500/50 hover:bg-cosmos-700/30 transition-all duration-200 cursor-pointer"
          >
            <span className="text-2xl flex-shrink-0 group-hover:scale-110 transition-transform duration-200">
              {chapter.icon}
            </span>
            <span className="text-sm text-cosmos-100 font-medium leading-snug">
              {chapter.title}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-8 text-center">
        <button
          onClick={onBack}
          className="text-cosmos-400 text-sm hover:text-cosmos-200 transition-colors"
        >
          ← Change sign
        </button>
      </div>
    </div>
  )
}
