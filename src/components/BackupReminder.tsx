import React from 'react';
import { Download } from 'lucide-react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { t } from '../i18n';

interface BackupReminderProps {
  lastBackupAt: number | null;
  completedCount: number;
  onBackup: () => void;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Shows up when you have workouts but no backup in the last 7 days. */
export const BackupReminder: React.FC<BackupReminderProps> = ({
  lastBackupAt,
  completedCount,
  onBackup,
}) => {
  const age = lastBackupAt === null ? Infinity : Date.now() - lastBackupAt;
  if (completedCount < 1 || age < WEEK_MS) return null;

  const days = Math.floor(age / (24 * 60 * 60 * 1000));
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-ink">
          <Download className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-sm font-extrabold">{t('backup.title')}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {lastBackupAt === null ? t('backup.never') : t('backup.ago', { days })}
          </p>
        </div>
      </div>
      <Button variant="secondary" full onClick={onBackup}>
        {t('backup.button')}
      </Button>
    </Card>
  );
};
