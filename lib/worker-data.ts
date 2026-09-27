import type { Database } from '@biltme/backend';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

import { bilt } from '@/lib/bilt';
import { useAuth } from '@/lib/auth-context';
import { addDays, isoDate } from '@/lib/dates';
import i18n from '@/lib/i18n';

type Tables = Database['public']['Tables'];
type PlantSeed = [
  siteId: string,
  commonName: string,
  species: string,
  kind: NonNullable<Tables['plants']['Insert']['kind']>,
  zone: string,
  status: NonNullable<Tables['plants']['Insert']['status']>,
  nextTask: string,
  dayOffset: number,
];

export type WorkerProfile = Tables['worker_profiles']['Row'];
export type Site = Tables['sites']['Row'];
export type Plant = Tables['plants']['Row'];
export type Job = Tables['jobs']['Row'];

export interface WorkerData {
  profile: WorkerProfile;
  sites: Site[];
  plants: Plant[];
  jobs: Job[];
}

const queryKey = (userId: string) => ['worker-data', userId] as const;

async function seedWorkerData(userId: string, email?: string): Promise<void> {
  const displayName = email?.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Mart Kivi';
  const fullName = displayName.includes(' ') ? displayName : 'Mart Kivi';

  const { error: profileError } = await bilt.from('worker_profiles').upsert({
    user_id: userId,
    full_name: fullName,
  });
  if (profileError) throw profileError;

  const { data: existingSites, error: existingError } = await bilt
    .from('sites')
    .select('id')
    .limit(1);
  if (existingError) throw existingError;
  if (existingSites.length > 0) return;

  const { data: sites, error: siteError } = await bilt
    .from('sites')
    .insert([
      {
        owner_user_id: userId,
        name: 'Ülemiste Business Park',
        subtitle: 'Grounds',
        address: 'Valukoja 8',
        city: 'Tallinn',
        latitude: 59.42267,
        longitude: 24.79955,
        zones: ['North courtyard', 'Parking edge', 'Canal walk'],
        crew_names: ['Mart', 'Kaisa', 'Liis'],
        lead_name: 'Mart',
      },
      {
        owner_user_id: userId,
        name: 'Hotel Nordic Grand',
        subtitle: 'Entrance & terrace',
        address: 'Rävala pst 3',
        city: 'Tallinn',
        latitude: 59.43372,
        longitude: 24.75722,
        zones: ['Front entrance', 'Terrace beds'],
        crew_names: ['Liis', 'Mart'],
        lead_name: 'Liis',
      },
      {
        owner_user_id: userId,
        name: 'Villa Kadriorg',
        subtitle: 'Private garden',
        address: 'Koidula 14',
        city: 'Tallinn',
        latitude: 59.43977,
        longitude: 24.79287,
        zones: ['Back garden', 'Front slope'],
        crew_names: ['Mart', 'Janis'],
        lead_name: 'Mart',
      },
    ])
    .select();
  if (siteError) throw siteError;

  const [ulemiste, hotel, villa] = sites;
  if (!ulemiste || !hotel || !villa) throw new Error('Could not prepare assigned sites');

  const today = new Date();
  const plantRows = (
    [
      [
        ulemiste.id,
        'Small-leaved lime',
        'Tilia cordata',
        'Tree',
        'North courtyard',
        'healthy',
        'Crown inspection',
        1,
      ],
      [
        ulemiste.id,
        'White cedar hedge',
        'Thuja occidentalis',
        'Hedge',
        'Parking edge',
        'attention',
        'Clipping',
        -2,
      ],
      [
        ulemiste.id,
        'Silver birch row',
        'Betula pendula',
        'Tree',
        'Canal walk',
        'healthy',
        'Stake check',
        12,
      ],
      [
        ulemiste.id,
        'Courtyard lawn',
        'Festuca rubra',
        'Lawn',
        'North courtyard',
        'healthy',
        'Mowing',
        0,
      ],
      [
        ulemiste.id,
        'Rain garden',
        'Carex elata',
        'Flower bed',
        'North courtyard',
        'healthy',
        'Weeding',
        5,
      ],
      [
        ulemiste.id,
        'Parking hedge',
        'Carpinus betulus',
        'Hedge',
        'Parking edge',
        'healthy',
        'Shape check',
        8,
      ],
      [
        ulemiste.id,
        'Canal shrubs',
        'Cornus alba',
        'Shrub',
        'Canal walk',
        'attention',
        'Mulching',
        2,
      ],
      [hotel.id, 'Main lawn', 'Poa pratensis', 'Lawn', 'Front entrance', 'healthy', 'Mowing', 0],
      [
        hotel.id,
        'Bigleaf hydrangea',
        'Hydrangea macrophylla',
        'Shrub',
        'Terrace beds',
        'critical',
        'Deep watering + feeding',
        -1,
      ],
      [
        hotel.id,
        'Yew planters',
        'Taxus baccata',
        'Shrub',
        'Front entrance',
        'healthy',
        'Shape pruning',
        7,
      ],
      [
        villa.id,
        'Common lilac',
        'Syringa vulgaris',
        'Shrub',
        'Back garden',
        'critical',
        'Watering + mulch',
        -1,
      ],
      [villa.id, 'Meadow lawn', 'Festuca ovina', 'Lawn', 'Front slope', 'healthy', 'Mowing', 3],
    ] satisfies PlantSeed[]
  ).map(([siteId, commonName, species, kind, zone, status, nextTask, dayOffset], index) => {
    const site = sites.find((item) => item.id === siteId) ?? ulemiste;
    return {
      owner_user_id: userId,
      site_id: siteId,
      common_name: commonName,
      species,
      kind,
      zone,
      status,
      next_task: nextTask,
      next_care_date: isoDate(addDays(today, dayOffset)),
      latitude: site.latitude + (index % 3) * 0.00016 - 0.00015,
      longitude: site.longitude + (index % 4) * 0.00013 - 0.00018,
    };
  });

  const { data: plants, error: plantError } = await bilt.from('plants').insert(plantRows).select();
  if (plantError) throw plantError;

  const hydrangea = plants.find((plant) => plant.common_name === 'Bigleaf hydrangea');
  const lilac = plants.find((plant) => plant.common_name === 'Common lilac');
  const hedge = plants.find((plant) => plant.common_name === 'White cedar hedge');

  const { error: jobsError } = await bilt.from('jobs').insert([
    {
      owner_user_id: userId,
      site_id: villa.id,
      plant_id: lilac?.id,
      title: 'Deep watering',
      job_date: isoDate(today),
      start_time: '08:00:00',
      duration_hours: 2,
      weather_note: 'Moved earlier — warm spell',
    },
    {
      owner_user_id: userId,
      site_id: hotel.id,
      plant_id: hydrangea?.id,
      title: 'Terrace bed check',
      job_date: isoDate(addDays(today, 1)),
      start_time: '07:30:00',
      duration_hours: 1.5,
    },
    {
      owner_user_id: userId,
      site_id: ulemiste.id,
      plant_id: hedge?.id,
      title: 'Parking edge hedge check',
      job_date: isoDate(addDays(today, 3)),
      start_time: '09:20:00',
      duration_hours: 1,
    },
  ]);
  if (jobsError) throw jobsError;
}

async function loadWorkerData(userId: string, email?: string): Promise<WorkerData> {
  await seedWorkerData(userId, email);

  const [profileResult, sitesResult, plantsResult, jobsResult] = await Promise.all([
    bilt.from('worker_profiles').select('*').single(),
    bilt.from('sites').select('*').order('name'),
    bilt.from('plants').select('*').order('common_name'),
    bilt.from('jobs').select('*').order('job_date').order('start_time'),
  ]);

  const error = profileResult.error ?? sitesResult.error ?? plantsResult.error ?? jobsResult.error;
  if (error) throw error;
  if (!profileResult.data || !sitesResult.data || !plantsResult.data || !jobsResult.data) {
    throw new Error('Worker data could not be loaded');
  }

  return {
    profile: profileResult.data,
    sites: sitesResult.data,
    plants: plantsResult.data,
    jobs: jobsResult.data,
  };
}

export function useWorkerData() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKey(user?.id ?? 'signed-out'),
    queryFn: () => loadWorkerData(user!.id, user!.email),
    enabled: Boolean(user),
  });
}

export function useRefreshWorkerData() {
  const { user } = useAuth();
  const client = useQueryClient();
  return () =>
    user ? client.invalidateQueries({ queryKey: queryKey(user.id) }) : Promise.resolve();
}

async function currentPosition(enabled: boolean) {
  if (!enabled) return null;
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return null;
  const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: result.coords.latitude, longitude: result.coords.longitude };
}

async function pickCameraPhoto() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error(i18n.t('errors.cameraPermission'));
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.82,
    allowsEditing: false,
  });
  return result.canceled ? null : result.assets[0];
}

async function uploadPhoto(userId: string, folder: string, uri: string, mimeType?: string | null) {
  const response = await fetch(uri);
  const blob = await response.blob();
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/${folder}/${Date.now()}.${extension}`;
  const { error } = await bilt.storage.from('proof-photos').upload(path, blob, {
    contentType: mimeType ?? 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export function useCompleteJob() {
  const { user } = useAuth();
  const data = useWorkerData();
  const refresh = useRefreshWorkerData();

  return useMutation({
    mutationFn: async (job: Job) => {
      if (!user) throw new Error(i18n.t('errors.signInToFinish'));
      const asset = await pickCameraPhoto();
      if (!asset) return false;
      const position = await currentPosition(data.data?.profile.geotag_photos ?? true);
      const path = await uploadPhoto(user.id, `jobs/${job.id}`, asset.uri, asset.mimeType);
      const { error: proofError } = await bilt.from('proof_photos').insert({
        owner_user_id: user.id,
        job_id: job.id,
        storage_path: path,
        latitude: position?.latitude,
        longitude: position?.longitude,
      });
      if (proofError) throw proofError;
      const { error: jobError } = await bilt
        .from('jobs')
        .update({ status: 'done', completed_at: new Date().toISOString() })
        .eq('id', job.id);
      if (jobError) throw jobError;
      return true;
    },
    onSuccess: async (saved) => {
      if (saved) await refresh();
    },
  });
}

export function useToggleJobSkipped() {
  const refresh = useRefreshWorkerData();
  return useMutation({
    mutationFn: async (job: Job) => {
      const { error } = await bilt
        .from('jobs')
        .update({ status: job.status === 'skipped' ? 'planned' : 'skipped' })
        .eq('id', job.id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
}

export { currentPosition, pickCameraPhoto, uploadPhoto };
