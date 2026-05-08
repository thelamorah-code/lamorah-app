import prisma from '../utils/prisma';

export const draftPublishService = {
  async publish(draftId: string): Promise<{ abayaId: string }> {
    const draft = await prisma.abayaDraft.findUnique({ where: { id: draftId } });

    if (!draft) throw new Error('Draft not found');
    if (draft.status === 'published') throw new Error('Draft already published');
    if (draft.status !== 'approved' && draft.status !== 'needs_review' && draft.status !== 'ai_ready') {
      throw new Error(`Draft status must be approved before publishing. Current: ${draft.status}`);
    }

    const imageUrl = draft.approvedImagePath || draft.aiImagePath || draft.originalImagePath;

    const abaya = await prisma.abaya.create({
      data: {
        name: draft.name || draft.aiSuggestedName || 'Untitled Abaya',
        brand: draft.brand || 'THE LAMORAH',
        description: draft.aiDescription || '',
        material: draft.material || draft.aiFabric || '',
        price: draft.price || 0,
        category: draft.category || draft.aiCategory || 'Everyday',
        availabilityType: 'Both',
        isActive: true,
        colors: draft.colors.length > 0 ? draft.colors : (draft.aiColor ? [draft.aiColor] : []),
        style: draft.style || draft.aiStyle || '',
        fabric: draft.fabric || draft.aiFabric || '',
        sizes: ['S', 'M', 'L', 'XL'],
        images: {
          create: [
            {
              url: imageUrl,
              isPrimary: true,
              order: 0,
            },
          ],
        },
      },
    });

    await prisma.abayaDraft.update({
      where: { id: draftId },
      data: {
        status: 'published',
        abayaId: abaya.id,
      },
    });

    return { abayaId: abaya.id };
  },
};
