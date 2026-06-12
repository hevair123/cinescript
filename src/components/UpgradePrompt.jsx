import { FREE_SESSION_LIMIT } from '../services/firebaseService'

export default function UpgradePrompt({ sign, onDismiss }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <div className="text-5xl mb-4">✦</div>

        <h2 className="text-xl font-semibold text-cosmos-50 mb-2">
          You've completed {FREE_SESSION_LIMIT} free sessions
        </h2>
        <p className="text-cosmos-300 text-sm mb-6 leading-relaxed">
          Upgrade to Premium for unlimited coaching sessions with Coach {sign?.name} and all 12 zodiac coaches
          across every life topic.
        </p>

        <div className="bg-cosmos-800 border border-cosmos-700/50 rounded-2xl p-6 mb-6 text-left">
          <div className="space-y-3">
            {[
              'Unlimited coaching sessions',
              'All 12 zodiac coach personas',
              'All 20 life coaching chapters',
              'Full session history saved',
              'Personalized action plans',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-sm text-cosmos-200">
                <span className="text-gold-400 text-xs">✦</span>
                {feature}
              </div>
            ))}
          </div>
        </div>

        <button className="w-full bg-gold-500 hover:bg-gold-400 text-cosmos-950 font-semibold py-3 rounded-xl transition-colors text-sm mb-3">
          Upgrade to Premium — $9/mo
        </button>

        <button
          onClick={onDismiss}
          className="text-cosmos-400 text-sm hover:text-cosmos-200 transition-colors"
        >
          Maybe later
        </button>
      </div>
    </div>
  )
}
