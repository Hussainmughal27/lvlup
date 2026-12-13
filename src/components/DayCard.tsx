import React from 'react';
import { ChevronRight, Moon } from 'lucide-react';
import { t } from '../i18n';
import { WeekdayKey } from '../types/fitness';
import { sessionLabel } from '../utils/planHelpers';

interface DayCardProps {
    dayKey: WeekdayKey;
    sessionKey: string;
    exerciseCount: number;
    isToday: boolean;
    isSelected: boolean;
    onSelect: () => void;
}

export const DayCard: React.FC<DayCardProps> = ({
    dayKey,
    sessionKey,
    exerciseCount,
    isToday,
    isSelected,
    onSelect,
}) => {
    const isRest = sessionKey === 'rest';

    return (
        <button
            type="button"
            onClick={onSelect}
            className={`flex min-h-14 w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${isSelected
                    ? 'border-accent bg-elevated'
                    : 'border-line bg-surface active:bg-elevated'
                }`}
        >
            <div className="flex items-center gap-3">
                <div
                    className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold uppercase ${isToday
                            ? 'bg-accent text-accent-ink'
                            : 'bg-bg text-muted'
                        }`}
                >
                    {t(`days.${dayKey}`)}
                </div>

                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-[15px] font-bold text-ink">
                            {sessionKey === 'rest' ? t('sessions.rest') : sessionLabel(sessionKey)}
                        </span>
                        {isToday && (
                            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                {t('nav.today')}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted">
                        {isRest
                            ? t('plan.restSummary')
                            : t('today.exerciseCount', { count: exerciseCount })}
                    </p>
                </div>
            </div>

            {isRest ? (
                <Moon className="h-4 w-4 shrink-0 text-muted" />
            ) : (
                <ChevronRight
                    className={`h-5 w-5 shrink-0 transition-transform ${isSelected ? 'rotate-90 text-accent' : 'text-muted'
                        }`}
                />
            )}
        </button>
    );
};