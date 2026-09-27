import { MapPin, Navigation, Users } from 'lucide-react-native';
import { Button, Typography, useThemeColor } from 'heroui-native';
import { Alert, Linking, ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/AppHeader';
import MapView from '@/components/MapView';
import { ErrorState, LoadingState } from '@/components/ScreenState';
import { useWorkerData } from '@/lib/worker-data';

const openInGoogleMaps = async (latitude: number, longitude: number) => {
  const destination = encodeURIComponent(`${latitude},${longitude}`);
  const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open Google Maps', 'Please try again from your maps app.');
  }
};

export default function LocationsScreen() {
  const worker = useWorkerData();
  const accentForeground = useThemeColor('accent-foreground');
  const muted = useThemeColor('muted');

  if (worker.isPending) return <LoadingState label="Loading assigned locations…" />;
  if (worker.isError)
    return <ErrorState message={worker.error.message} onRetry={() => void worker.refetch()} />;

  const firstName = worker.data.profile.full_name.split(' ')[0] || 'you';

  return (
    <View className="bg-background flex-1">
      <AppHeader />
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-safe-offset-28 pt-6"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Typography className="text-accent mb-1 text-xs font-bold">Assigned sites</Typography>
          <Typography className="text-foreground text-3xl font-bold tracking-tight">
            Locations
          </Typography>
          <Typography className="text-muted mt-1 text-sm">
            {worker.data.sites.length} sites for {firstName}
          </Typography>
        </View>

        {worker.data.sites.map((site) => {
          const plants = worker.data.plants.filter((plant) => plant.site_id === site.id);
          return (
            <View
              key={site.id}
              className="border-border bg-surface overflow-hidden rounded-2xl border"
            >
              <View className="p-4">
                <View className="flex-row items-start gap-3">
                  <View className="min-w-0 flex-1">
                    <Typography className="text-foreground text-lg font-bold">
                      {site.name}
                    </Typography>
                    <Typography className="text-muted text-sm">{site.subtitle}</Typography>
                    <View className="mt-2 flex-row items-center gap-1">
                      <MapPin color={muted} size={14} />
                      <Typography className="text-muted shrink text-xs">
                        {site.address}, {site.city}
                      </Typography>
                    </View>
                  </View>
                  <View className="bg-accent-soft rounded-lg px-2.5 py-1.5">
                    <Typography className="text-accent text-xs font-semibold">
                      {plants.length} plants
                    </Typography>
                  </View>
                </View>
              </View>

              <MapView
                style={{ height: 220, width: '100%' }}
                initialRegion={{
                  latitude: site.latitude,
                  longitude: site.longitude,
                  latitudeDelta: 0.004,
                  longitudeDelta: 0.004,
                }}
                markers={plants.map((plant) => ({
                  id: plant.id,
                  coordinate: {
                    latitude: plant.latitude ?? site.latitude,
                    longitude: plant.longitude ?? site.longitude,
                  },
                  title: plant.common_name,
                  description: plant.zone,
                  color:
                    plant.status === 'critical'
                      ? 'red'
                      : plant.status === 'attention'
                        ? 'orange'
                        : 'green',
                }))}
                zoomEnabled
                scrollEnabled
              />

              <View className="p-4">
                <Button
                  className="h-12"
                  onPress={() => void openInGoogleMaps(site.latitude, site.longitude)}
                >
                  <Navigation color={accentForeground} size={18} />
                  <Button.Label>Open in Google Maps</Button.Label>
                </Button>
              </View>

              <View className="border-border flex-row items-center gap-2 border-t p-4">
                <Users color={muted} size={16} />
                <Typography className="text-muted text-xs">
                  {site.crew_names.join(' · ')}
                </Typography>
                <Typography className="text-foreground ml-auto text-xs font-semibold">
                  {site.lead_name} leads
                </Typography>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
