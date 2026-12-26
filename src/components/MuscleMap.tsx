import { MuscleGroup } from '../types/fitness';
import { t } from '../i18n';

interface MapProps {
  muscles: ReadonlySet<MuscleGroup>;
}

// Original preview 02 artwork. Mirror the anatomical panels about the centre line.
function Figure({ muscles, back }: MapProps & { back: boolean }) {
  const region = (muscle: MuscleGroup) => ({
    'data-muscle': muscle,
    'data-trained': muscles.has(muscle),
    className: muscles.has(muscle) ? 'fill-signal' : 'fill-muted/50',
  });
  const half = (
    <>
      <path d="M50 34Q39 30 30 37Q25 44 32 58L36 78Q37 86 33 95Q29 106 30 118L35 148Q37 152 35 160Q33 171 38 188L39 206Q33 210 32 215Q38 218 46 214L46 205Q44 193 47 173Q48 165 46 158L48 140Q49 125 50 116Z" />
      <path d="M32 35Q22 36 22 51L20 63 17 72Q13 76 11 87L7 102 12 105Q16 100 20 88L24 78Q29 71 31 59L34 49Z" />
      <path d="M7 101Q3 104 2 110L1 114Q2 116 5 111L5 119Q7 122 11 115L13 105Z" />
      <path d="M36 34Q22 33 22 54Q27 50 30 52L35 42Z" {...region('shoulders')} />
      <path d="M28 51Q21 51 19 63L18 72Q25 74 29 57Z" {...region(back ? 'triceps' : 'biceps')} />
      <path d="M18 74Q12 78 11 89L8 99Q15 94 20 78Z" />
      {back ? (
        <>
          <path d="M50 31Q45 29 44 26Q41 32 32 35Q42 35 44 43Q46 49 50 53Z" {...region('back')} />
          <path d="M34 37Q29 43 31 51Q35 55 43 49Q43 38 34 37Z" {...region('back')} />
          <path d="M31 52Q37 56 43 50Q44 56 49 58L49 83Q46 79 42 76Q38 73 36 68L32 59Z" {...region('back')} />
          <path d="M37 72Q41 76 49 85L49 93Q45 88 36 88Q38 80 37 72Z" {...region('back')} />
          <path d="M35 91Q38 86 49 94L49 111Q40 116 30 108Q30 97 35 91Z" {...region('glutes')} />
          <path d="M30 111Q34 114 42 115L40 136 37 150Q30 131 30 111Z" {...region('hamstrings')} />
          <path d="M43 115L49 113 47 138 42 150Q39 142 43 115Z" {...region('hamstrings')} />
          <path d="M37 157Q41 160 45 157Q49 171 42 184Q35 186 35 170Z" {...region('calves')} />
        </>
      ) : (
        <>
          <path d="M49 40Q42 35 35 37Q30 41 31 51Q37 58 49 53Z" {...region('chest')} />
          <path d="M32 54L39 57Q39 66 42 79L38 85Z" {...region('core')} />
          <path d="M41 58L49 56 49 64 42 65ZM42 67L49 66 49 73 43 74ZM43 76L49 75 49 86 43 81Z" {...region('core')} />
          <path d="M35 88L49 89 49 108 32 97Z" />
          <path d="M32 100Q28 116 35 139L38 145Q44 122 32 100Z" {...region('quads')} />
          <path d="M35 101L48 111Q49 143 41 148Q44 121 35 101Z" {...region('quads')} />
          <path d="M36 150Q40 148 45 150L43 158 38 158Z" />
          <path d="M37 160Q34 173 41 197L42 170Z" />
        </>
      )}
    </>
  );
  return (
    <figure className="text-center text-xs text-muted">
      <svg aria-hidden="true" viewBox="0 0 100 220" className="mx-auto h-32 [@media(max-height:680px)]:h-24 fill-muted/35 stroke-bg" strokeWidth="1.1">
        <path d="M44 21Q46 29 39 31L34 34 50 46 66 34 61 31Q54 29 56 21Z" />
        <path d="M40 13Q38 2 50 2Q62 2 60 13Q62 12 60 17L59 18Q56 27 50 27Q44 27 41 18L40 17Q38 12 40 13Z" />
        {half}
        <g transform="translate(100 0) scale(-1 1)">{half}</g>
      </svg>
      <figcaption>{back ? 'Back' : 'Front'}</figcaption>
    </figure>
  );
}

export function MuscleMap({ muscles }: MapProps) {
  return (
    <section className="py-3">
      <h2 className="heading">Muscles trained</h2>
      {muscles.size ? (
        <div className="mt-2 grid grid-cols-[1fr_1fr_1.65fr] items-center gap-2">
          <Figure back={false} muscles={muscles} />
          <Figure back muscles={muscles} />
          <ul className="space-y-1.5 text-sm font-medium">
            {Array.from(muscles, muscle => (
              <li key={muscle} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-sm bg-signal" />
                {t(`muscles.${muscle}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">No muscle groups to show. The map excludes cardio, warm-ups and unfinished sets.</p>
      )}
    </section>
  );
}
