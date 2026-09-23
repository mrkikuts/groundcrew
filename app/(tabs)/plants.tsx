import { router } from 'expo-router';
import { Button, Input, Typography } from 'heroui-native';
import { ChevronRight, Plus, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/AppHeader';
import { ErrorState, LoadingState } from '@/components/ScreenState';
import { formatShortDate } from '@/lib/dates';
import { useWorkerData } from '@/lib/worker-data';

const statusClass = {
  healthy: 'bg-success',
  attention: 'bg-warning',
  critical: 'bg-danger',
} as const;

export default function PlantsScreen() {
  const worker = useWorkerData();
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    if (!worker.data) return [];
    const value = query.trim().toLowerCase();
    return worker.data.plants.filter(
      (plant) =>
        !value ||
        [plant.common_name, plant.species, plant.zone].some((field) =>
          field.toLowerCase().includes(value),
        ),
    );
  }, [query, worker.data]);

  if (worker.isPending) return <LoadingState label="Loading the plant register…" />;
  if (worker.isError)
    return <ErrorState message={worker.error.message} onRetry={() => void worker.refetch()} />;

  return (
    <View className="bg-background flex-1">
      <AppHeader />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-safe-offset-28 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-end gap-4">
          <View className="min-w-0 flex-1">
            <Typography className="text-accent mb-1 text-xs font-bold">Care register</Typography>
            <Typography className="text-foreground text-3xl font-bold tracking-tight">
              Plants & areas
            </Typography>
            <Typography className="text-muted mt-1 text-sm">
              {results.length} of {worker.data.plants.length} assigned items
            </Typography>
          </View>
          <Button size="sm" onPress={() => router.push('/plant/new')}>
            <Plus size={17} />
            <Button.Label>Add</Button.Label>
          </Button>
        </View>

        <View className="border-field-border bg-field flex-row items-center gap-2 rounded-xl border px-3">
          <Search size={17} className="text-muted" />
          <Input
            className="flex-1 border-0 bg-transparent px-0"
            value={query}
            onChangeText={setQuery}
            placeholder="Search plant, site or area"
          />
        </View>

        {worker.data.sites.map((site) => {
          const plants = results.filter((plant) => plant.site_id === site.id);
          if (plants.length === 0) return null;
          return (
            <View key={site.id} className="gap-2">
              <Typography className="text-muted text-xs font-bold">
                {site.name} · {plants.length}
              </Typography>
              <View className="border-border bg-surface overflow-hidden rounded-2xl border">
                {plants.map((plant, index) => (
                  <Pressable
                    key={plant.id}
                    onPress={() =>
                      router.push({ pathname: '/plant/[id]', params: { id: plant.id } })
                    }
                    className={`flex-row items-center gap-3 p-4 ${index < plants.length - 1 ? 'border-border border-b' : ''}`}
                  >
                    <View className={`h-2.5 w-2.5 rounded-full ${statusClass[plant.status]}`} />
                    <View className="min-w-0 flex-1">
                      <Typography
                        className="text-foreground text-sm font-semibold"
                        numberOfLines={1}
                      >
                        {plant.common_name}
                      </Typography>
                      <Typography className="text-muted mt-0.5 text-xs" numberOfLines={1}>
                        {plant.zone}
                        {plant.next_task ? ` · ${plant.next_task}` : ''}
                        {plant.next_care_date ? ` ${formatShortDate(plant.next_care_date)}` : ''}
                      </Typography>
                    </View>
                    <ChevronRight size={17} className="text-muted" />
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
