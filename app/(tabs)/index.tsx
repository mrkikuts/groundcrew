import { CloudSun } from 'lucide-react-native';
import { Typography, useThemeColor } from 'heroui-native';
import { useMemo, useState } from 'react';
import { ScrollView, Pressable, View } from 'react-native';

import { AppHeader } from '@/components/AppHeader';
import { JobCard } from '@/components/JobCard';
import { ErrorState, LoadingState } from '@/components/ScreenState';
import { addDays, isoDate, startOfWeek, weekdayShort } from '@/lib/dates';
import { useWorkerData } from '@/lib/worker-data';

export default function MyDayScreen() {
  const worker = useWorkerData();
  const accentForeground = useThemeColor('accent-foreground');
  const week = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(new Date()), index)),
    [],
  );
  const today = isoDate(new Date());
  const [selectedDate, setSelectedDate] = useState(today);

  if (worker.isPending) return <LoadingState />;
  if (worker.isError)
    return <ErrorState message={worker.error.message} onRetry={() => void worker.refetch()} />;

  const jobs = worker.data.jobs.filter((job) => job.job_date === selectedDate);
  const completed = jobs.filter((job) => job.status === 'done').length;
  const firstName = worker.data.profile.full_name.split(' ')[0] || 'there';

  return (
    <View className="bg-background flex-1">
      <AppHeader />
      <ScrollView
        contentContainerClassName="gap-6 px-5 pb-safe-offset-28 pt-6"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Typography className="text-accent mb-1 text-xs font-bold">Your workday</Typography>
          <Typography className="text-foreground text-3xl font-bold tracking-tight">
            Tere, {firstName}
          </Typography>
          <Typography className="text-muted mt-1 text-sm font-medium">
            {new Intl.DateTimeFormat('en', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            }).format(new Date(`${selectedDate}T12:00:00`))}{' '}
            · {completed}/{jobs.length} jobs done
          </Typography>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {week.map((date) => {
            const value = isoDate(date);
            const active = value === selectedDate;
            return (
              <Pressable
                key={value}
                onPress={() => setSelectedDate(value)}
                className={`min-w-14 items-center rounded-xl border px-3 py-2.5 ${active ? 'border-accent bg-accent' : 'border-border bg-surface'}`}
              >
                <Typography
                  className={`text-xs font-semibold ${active ? 'text-accent-foreground' : 'text-foreground'}`}
                >
                  {weekdayShort(date)}
                </Typography>
                <Typography
                  className={`mt-1 text-xs ${active ? 'text-accent-foreground/75' : 'text-muted'}`}
                >
                  {date.getDate()}
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="border-accent/25 bg-accent-soft flex-row items-center gap-3 rounded-2xl border p-4">
          <CloudSun color={accentForeground} size={22} />
          <View>
            <Typography className="text-foreground text-sm font-semibold">
              13°C · Mild and dry
            </Typography>
            <Typography className="text-muted text-xs">1 job moved earlier — warm spell</Typography>
          </View>
        </View>

        <View className="gap-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              site={worker.data.sites.find((site) => site.id === job.site_id)}
            />
          ))}
          {jobs.length === 0 ? (
            <View className="border-border bg-surface items-center rounded-2xl border px-5 py-10">
              <Typography className="text-foreground text-base font-semibold">
                No jobs scheduled
              </Typography>
              <Typography className="text-muted mt-1 text-sm">This day is clear.</Typography>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
