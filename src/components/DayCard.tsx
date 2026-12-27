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
            aria-expanded={isRest ? undefined : isSelected}
            className={`flex min-h-14 w-full items-center gap-3 border-l-[3px] py-2 pr-1 pl-3 text-left transition-colors ${
                isToday ? 'border-accent bg-accent/10' : 'border-transparent'
            }`}
        >
            <span className={`w-10 shrink-0 text-xs font-extrabold uppercase ${isToday ? 'text-accent' : 'text-muted'}`}>
                {t(`days.${dayKey}`)}
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                    <span className={`truncate text-[15px] font-bold ${isRest ? 'text-muted' : 'text-ink'}`}>
                        {isRest ? t('sessions.rest') : sessionLabel(sessionKey)}
                    </span>
                    {isToday && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-accent">{t('nav.today')}</span>
                    )}
                </span>
                {!isRest && <span className="block text-xs text-muted">{t('today.exerciseCount', { count: exerciseCount })}</span>}
            </span>
            {isRest ? (
                <Moon className="h-4 w-4 shrink-0 text-muted" />
            ) : (
                <ChevronRight
                    className={`h-5 w-5 shrink-0 transition-transform ${isSelected ? 'rotate-90 text-accent' : 'text-muted'}`}
                />
            )}
        </button>
    );
};
