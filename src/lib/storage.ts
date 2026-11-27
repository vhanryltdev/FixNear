import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface ImageUploadResult {
  url: string | null;
  error: string | null;
}

/**
 * Allows user to pick an image from their device library.
 */
export async function pickImageFromDevice(): Promise<string | null> {
  try {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      return result.assets[0].uri;
    }
    return null;
  } catch (err) {
    console.warn('[FixNear ImagePicker] Error picking image:', err);
    return null;
  }
}

/**
 * Uploads an image URI to Supabase Storage (bucket: avatars or portfolio).
 */
export async function uploadImageToSupabase(
  uri: string,
  bucket: 'avatars' | 'portfolio' = 'avatars',
  fileNamePrefix: string = 'avatar'
): Promise<ImageUploadResult> {
  if (!isSupabaseConfigured) {
    // Return the local URI for offline/demo operation
    return { url: uri, error: null };
  }

  try {
    const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${fileNamePrefix}-${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    let body: any;

    if (Platform.OS === 'web') {
      const res = await fetch(uri);
      body = await res.blob();
    } else {
      const response = await fetch(uri);
      body = await response.blob();
    }

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, body, {
        contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
        upsert: true,
      });

    if (uploadError) {
      return { url: null, error: uploadError.message };
    }

    // Get public URL
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);

    return { url: data.publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err?.message || 'Failed to upload image' };
  }
}
