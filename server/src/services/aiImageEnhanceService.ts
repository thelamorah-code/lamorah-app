import { v4 as uuidv4 } from 'uuid';
import { storageService } from './storageService';

export const aiImageEnhanceService = {
  async enhanceImage(originalPublicUrl: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 600 + Math.random() * 400));

    const ext = originalPublicUrl.split('.').pop() || 'jpg';
    const newFilename = `ai_${uuidv4()}.${ext}`;
    const aiUrl = await storageService.copyFile(
      storageService.getAbsolutePath(originalPublicUrl),
      newFilename
    );

    return aiUrl;
  },
};
