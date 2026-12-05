import { supabase } from './supabase';

export async function uploadSpotImage(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase client is not initialized');

  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
  const filePath = `spot-images/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('spots')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from('spots').getPublicUrl(filePath);
  return data.publicUrl;
}