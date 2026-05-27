import prisma from '../utils/prisma';

export interface PublishValidationError {
  field: string;
  message: string;
}

function validateDraftForPublish(draft: any): PublishValidationError[] {
  const errors: PublishValidationError[] = [];

  const title = draft.name || draft.aiSuggestedName;
  if (!title || title.trim() === '') {
    errors.push({ field: 'title', message: 'Title is required before publishing' });
  }

  if (!draft.price || draft.price <= 0) {
    errors.push({ field: 'price', message: 'Price must be set before publishing' });
  }

  const category = draft.category || draft.aiCategory;
  if (!category) {
    errors.push({ field: 'category', message: 'Category is required before publishing' });
  }

  const color = draft.colors?.length > 0 ? draft.colors[0] : draft.aiColor;
  if (!color || color === 'Unknown') {
    errors.push({ field: 'color', message: 'Color must be confirmed before publishing' });
  }

  const hasApprovedImage = !!(draft.approvedImagePath || draft.aiImagePath || draft.originalImagePath);
  if (!hasApprovedImage) {
    errors.push({ field: 'image', message: 'An approved image is required before publishing' });
  }

  // Block exact duplicates from being published
  if (draft.duplicateType === 'exact') {
    errors.push({
      field: 'duplicate',
      message: `This image is flagged as an exact duplicate of "${draft.duplicateMatchName || 'an existing abaya'}". Review carefully before publishing.`,
    });
  }

  return errors;
}

export const draftPublishService = {
  async publish(draftId: string): Promise<{ abayaId: string }> {
    const draft = await prisma.abayaDraft.findUnique({ where: { id: draftId } });

    if (!draft) throw new Error('Draft not found');
    if (draft.status === 'published') throw new Error('Draft already published');

    const processingStatuses = ['uploaded', 'processing', 'cleaning', 'background_removal', 'embedding', 'duplicate_check'];
    if (processingStatuses.includes(draft.status)) {
      throw new Error('Draft must finish AI processing before publishing');
    }

    const validationErrors = validateDraftForPublish(draft);
    if (validationErrors.length > 0) {
      const messages = validationErrors.map(e => e.message).join('; ');
      throw new Error(`Cannot publish: ${messages}`);
    }

    const imageUrl = draft.approvedImagePath || draft.aiImagePath || draft.originalImagePath;
    const resolvedColor = draft.colors.length > 0 ? draft.colors : (draft.aiColor ? [draft.aiColor] : ['Black']);

    const abaya = await prisma.abaya.create({
      data: {
        name: (draft.name || draft.aiSuggestedName)!,
        brand: draft.brand || 'THE LAMORAH',
        description: draft.aiDescription || '',
        material: draft.material || draft.aiFabric || '',
        price: draft.price!,
        category: (draft.category || draft.aiCategory)!,
        availabilityType: 'Both',
        isActive: true,
        colors: resolvedColor,
        style: draft.style || draft.aiStyle || '',
        fabric: draft.fabric || draft.aiFabric || '',
        sizes: ['S', 'M', 'L', 'XL'],
        // Copy CLIP embedding from draft so future duplicate checks compare against it
        imageEmbedding: draft.imageEmbedding ?? undefined,
        images: {
          create: [{ url: imageUrl!, isPrimary: true, order: 0 }],
        },
      },
    });

    await prisma.abayaDraft.update({
      where: { id: draftId },
      data: { status: 'published', abayaId: abaya.id },
    });

    return { abayaId: abaya.id };
  },

  validateDraftForPublish,
};
