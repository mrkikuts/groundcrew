import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Button, Input, Label, TextField, Typography, useThemeColor } from 'heroui-native';
import { Camera, Check, Crosshair, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ErrorState, LoadingState } from '@/components/ScreenState';
import { useAuth } from '@/lib/auth-context';
import { bilt } from '@/lib/bilt';
import { translateData } from '@/lib/i18n';
import {
  currentPosition,
  pickCameraPhoto,
  uploadPhoto,
  useRefreshWorkerData,
  useWorkerData,
} from '@/lib/worker-data';

const kinds = ['Tree', 'Hedge', 'Lawn', 'Flower bed', 'Shrub'] as const;
const kindKeys = {
  Tree: 'tree',
  Hedge: 'hedge',
  Lawn: 'lawn',
  'Flower bed': 'flowerBed',
  Shrub: 'shrub',
} as const;

export default function NewPlantScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const worker = useWorkerData();
  const refresh = useRefreshWorkerData();
  const accentForeground = useThemeColor('accent-foreground');
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [kind, setKind] = useState<(typeof kinds)[number]>('Shrub');
  const [siteId, setSiteId] = useState('');
  const [zone, setZone] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; mimeType?: string | null } | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const selectedSite = worker.data?.sites.find(
    (site) => site.id === (siteId || worker.data?.sites[0]?.id),
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!user || !selectedSite) throw new Error(t('register.errors.chooseSite'));
      if (!photo) throw new Error(t('register.errors.takePhoto'));
      if (!name.trim()) throw new Error(t('register.errors.giveName'));
      const position =
        coords ?? (await currentPosition(worker.data?.profile.geotag_photos ?? true));
      const path = await uploadPhoto(user.id, 'plants', photo.uri, photo.mimeType);
      const { data: plant, error } = await bilt
        .from('plants')
        .insert({
          owner_user_id: user.id,
          site_id: selectedSite.id,
          common_name: name.trim(),
          species: species.trim(),
          kind,
          zone,
          status: 'healthy',
          latitude: position?.latitude ?? selectedSite.latitude,
          longitude: position?.longitude ?? selectedSite.longitude,
          photo_path: path,
        })
        .select()
        .single();
      if (error) throw error;
      const { error: proofError } = await bilt.from('proof_photos').insert({
        owner_user_id: user.id,
        plant_id: plant.id,
        storage_path: path,
        latitude: position?.latitude,
        longitude: position?.longitude,
      });
      if (proofError) throw proofError;
      await refresh();
      return plant.id;
    },
    onSuccess: (id) => router.replace({ pathname: '/plant/[id]', params: { id } }),
    onError: () => setMessage(t('settings.updateError')),
  });

  async function takePhoto() {
    setMessage(null);
    try {
      const asset = await pickCameraPhoto();
      if (asset) setPhoto({ uri: asset.uri, mimeType: asset.mimeType });
    } catch {
      setMessage(t('register.errors.camera'));
    }
  }
  async function useMySpot() {
    const position = await currentPosition(true);
    if (!position) {
      setMessage(t('register.errors.location'));
      return;
    }
    setCoords(position);
  }

  if (worker.isPending) return <LoadingState label={t('register.loading')} />;
  if (worker.isError)
    return <ErrorState message={worker.error.message} onRetry={() => void worker.refetch()} />;

  return (
    <KeyboardAvoidingView
      className="bg-background flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerClassName="gap-5 px-5 pb-safe-offset-8 pt-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Typography className="text-foreground text-2xl font-bold">
            {t('register.heading')}
          </Typography>
          <Typography className="text-muted mt-1 text-sm">{t('register.intro')}</Typography>
        </View>
        {photo ? (
          <View className="border-border bg-surface overflow-hidden rounded-2xl border">
            <Image
              source={{ uri: photo.uri }}
              style={{ width: '100%', height: 220, aspectRatio: 16 / 9 }}
              resizeMode="cover"
            />
            <View className="flex-row items-center p-3">
              <Check color="#227447" size={18} />
              <Typography className="text-success ml-2 text-sm font-medium">
                {t('register.photoReady')}
              </Typography>
              <Button className="ml-auto" size="sm" variant="ghost" onPress={takePhoto}>
                <Button.Label>{t('register.retake')}</Button.Label>
              </Button>
            </View>
          </View>
        ) : (
          <Button className="h-40 flex-col rounded-2xl" onPress={takePhoto}>
            <Camera color={accentForeground} size={30} />
            <Button.Label>{t('register.takePhoto')}</Button.Label>
          </Button>
        )}
        <View className="gap-4">
          <TextField isRequired>
            <Label>{t('register.name')}</Label>
            <Input
              value={name}
              onChangeText={setName}
              placeholder={t('register.namePlaceholder')}
            />
          </TextField>
          <TextField>
            <Label>{t('register.species')}</Label>
            <Input
              value={species}
              onChangeText={setSpecies}
              placeholder="Syringa vulgaris"
              autoCapitalize="words"
            />
          </TextField>
        </View>
        <View className="gap-2">
          <Typography className="text-foreground text-sm font-semibold">
            {t('register.type')}
          </Typography>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {kinds.map((item) => (
              <Pressable
                key={item}
                onPress={() => setKind(item)}
                className={`rounded-full border px-4 py-2 ${kind === item ? 'border-accent bg-accent-soft' : 'border-border bg-surface'}`}
              >
                <Typography
                  className={`text-sm font-medium ${kind === item ? 'text-accent' : 'text-foreground'}`}
                >
                  {t(`register.kinds.${kindKeys[item]}`)}
                </Typography>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <View className="gap-2">
          <Typography className="text-foreground text-sm font-semibold">
            {t('register.site')}
          </Typography>
          {worker.data.sites.map((site) => (
            <Pressable
              key={site.id}
              onPress={() => {
                setSiteId(site.id);
                setZone('');
              }}
              className={`rounded-xl border p-3 ${selectedSite?.id === site.id ? 'border-accent bg-accent-soft' : 'border-border bg-surface'}`}
            >
              <Typography className="text-foreground text-sm font-semibold">{site.name}</Typography>
              <Typography className="text-muted text-xs">
                {site.address}, {site.city}
              </Typography>
            </Pressable>
          ))}
        </View>
        {selectedSite ? (
          <View className="gap-2">
            <Typography className="text-foreground text-sm font-semibold">
              {t('register.area')}
            </Typography>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {selectedSite.zones.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setZone(item)}
                  className={`rounded-full border px-4 py-2 ${zone === item ? 'border-accent bg-accent-soft' : 'border-border bg-surface'}`}
                >
                  <Typography className="text-foreground text-sm">
                    {translateData(item, t)}
                  </Typography>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
        <View className="border-border bg-surface flex-row flex-wrap items-center gap-3 rounded-2xl border p-4">
          <MapPin size={20} className="text-accent" />
          <Typography className="text-foreground min-w-0 flex-1 text-sm">
            {coords
              ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
              : t('register.useSiteCentre')}
          </Typography>
          <Button size="sm" variant="secondary" onPress={useMySpot}>
            <Crosshair size={16} />
            <Button.Label>{t('register.mySpot')}</Button.Label>
          </Button>
        </View>
        {message ? <Typography className="text-danger text-sm">{message}</Typography> : null}
        <View className="flex-row gap-2">
          <Button className="flex-1" variant="secondary" onPress={() => router.back()}>
            <Button.Label>{t('common.cancel')}</Button.Label>
          </Button>
          <Button className="flex-[2]" onPress={() => save.mutate()} isDisabled={save.isPending}>
            <Check color={accentForeground} size={18} />
            <Button.Label>{save.isPending ? t('common.saving') : t('register.save')}</Button.Label>
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
