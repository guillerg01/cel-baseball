import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function exportFile(filename: string, text: string, mimeType: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const folder = FileSystem.cacheDirectory;
  if (!folder || !(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');
  const file = folder + filename;
  await FileSystem.writeAsStringAsync(file, text, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(file, { mimeType });
}
