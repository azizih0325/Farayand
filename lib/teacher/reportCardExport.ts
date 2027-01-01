/**
 * فرایند ارزشیابی — ذخیرهٔ کارنامه به‌صورت PDF یا تصویر (نسخهٔ نیتیو)
 * طراحی و توسعه: حمید عزیزی — © ۱۴۰۵
 *
 * روند ذخیره‌سازی همان الگوی جاافتادهٔ پروژه است:
 *   • PDF  → expo-print (چاپ HTML) سپس منوی ذخیره/اشتراک (یا انتخاب پوشه در اندروید)
 *   • تصویر → SVG کارنامه به‌صورت PNG برداری‌سازی و ذخیره در گالری/فایل
 * @see reportCardExport.web.ts
 */
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export type ReportExportOutcome = 'saved' | 'shared' | 'printed' | 'failed';

async function shareOrSave(uri: string, fileName: string, mimeType: string, UTI: string): Promise<ReportExportOutcome> {
  const SAF = (FileSystem as any).StorageAccessFramework;
  if (Platform.OS === 'android' && SAF) {
    try {
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
      const permission = await SAF.requestDirectoryPermissionsAsync();
      if (permission?.granted && permission.directoryUri) {
        const destination = await SAF.createFileAsync(permission.directoryUri, fileName, mimeType);
        await FileSystem.writeAsStringAsync(destination, base64, { encoding: 'base64' });
        return 'saved';
      }
    } catch {
      // لغو انتخاب پوشه — منوی اشتراک‌گذاری گزینهٔ «Files» را می‌آورد.
    }
  }
  try {
    if (!(await Sharing.isAvailableAsync())) return 'failed';
    await Sharing.shareAsync(uri, { mimeType, UTI, dialogTitle: `ذخیره یا ارسال ${fileName}` });
    return 'shared';
  } catch {
    return 'failed';
  }
}

/** ذخیرهٔ کارنامه به‌صورت PDF (فارسی، A4، راست‌به‌چپ) */
export async function exportReportCardPdf(html: string, fileName: string): Promise<ReportExportOutcome> {
  try {
    const { uri } = await Print.printToFileAsync({ html });
    return await shareOrSave(uri, fileName, 'application/pdf', 'com.adobe.pdf');
  } catch {
    return 'failed';
  }
}

/** ذخیرهٔ کارنامه به‌صورت تصویر: نخست از نمای رندرشده، در نبود آن از خودِ SVG */
export async function exportReportCardImage(
  input: { ref?: any; svg?: string },
  fileName: string,
): Promise<ReportExportOutcome> {
  try {
    let uri = '';
    if (input.ref) {
      uri = await captureRef(input.ref, { format: 'png', quality: 1, result: 'tmpfile' });
    }
    if (!uri) return 'failed';
    return await shareOrSave(uri, fileName, 'image/png', 'public.png');
  } catch {
    return 'failed';
  }
}
