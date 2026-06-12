import { SIGNS } from '../prompts/signs'

const ELEMENT_STYLES = {
  Fire: 'border-red-500/30 hover:border-red-400/60 hover:bg-red-950/20',
  Earth: 'border-green-500/30 hover:border-green-400/60 hover:bg-green-950/20',
  Air: 'border-yellow-400/30 hover:border-yellow-300/60 hover:bg-yellow-950/20',
  Water: 'border-blue-400/30 hover:border-blue-300/60 hover:bg-blue-950/20',
}

export default function SignSelector({ onSelect }) {
  return (
    <div className="flex-1 px-4 py-10 max-w-5xl mx-auto w-full">
      <div className="text-center mb-10">
        <div className="text-gold-400 text-4xl mb-4">✦</div>
        <h1 className="text-2xl font-semibold text-cosmos-50 mb-2">
          Prompted by the Stars
        </h1>
        <p className="text-cosmos-300 text-sm max-w-sm mx-auto">
          Ancient personality wisdom meets modern AI coaching. Choose your sign to begin.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {SIGNS.map((sign) => (
          <button
            key={sign.id}
            onClick={() => onSelect(sign)}
            className={`group relative rounded-xl border bg-cosmos-800/40 p-4 text-left transition-all duration-200 cursor-pointer ${ELEMENT_STYLES[sign.element]}`}
          >
            <div className="text-3xl mb-2 group-hover:scale-110 transition-transform duration-200">
              {sign.symbol}
            </div>
            <div className="font-semibold text-cosmos-50 text-sm mb-0.5">
              {sign.name}
            </div>
            <div className="text-cosmos-400 text-xs mb-2">
              {sign.dates}
            </div>
            <span className={`inline-block text-xs px-1.5 py-0.5 rounded bg-cosmos-700/50 ${sign.elementColor}`}>
              {sign.element}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
