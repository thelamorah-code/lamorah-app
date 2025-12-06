import prisma from '../utils/prisma';

export async function calculateBadges() {
  const abayas = await prisma.abaya.findMany({
    where: { isActive: true },
    select: {
      id: true,
      swipeCountRight: true,
      saves: true,
      gifts: true
    }
  });

  if (abayas.length === 0) {
    return { success: true, message: 'No abayas to calculate' };
  }

  const withScores = abayas.map(abaya => ({
    id: abaya.id,
    likedScore: abaya.swipeCountRight * 3 + abaya.saves * 5,
    savedScore: abaya.saves * 10,
    giftScore: abaya.gifts * 7
  }));

  const sortedByLiked = [...withScores].sort((a, b) => b.likedScore - a.likedScore);
  const sortedBySaved = [...withScores].sort((a, b) => b.savedScore - a.savedScore);
  const sortedByGift = [...withScores].sort((a, b) => b.giftScore - a.giftScore);

  const top10Percent = Math.max(1, Math.ceil(abayas.length * 0.1));

  const topLikedIds = new Set(sortedByLiked.slice(0, top10Percent).map(a => a.id));
  const topSavedIds = new Set(sortedBySaved.slice(0, top10Percent).map(a => a.id));
  const topGiftedIds = new Set(sortedByGift.slice(0, top10Percent).map(a => a.id));

  await prisma.abaya.updateMany({
    data: {
      isMostLiked: false,
      isMostSaved: false,
      isMostGifted: false
    }
  });

  for (const abaya of withScores) {
    const updateData: any = {
      likedScore: abaya.likedScore,
      savedScore: abaya.savedScore,
      giftScore: abaya.giftScore,
      isMostLiked: topLikedIds.has(abaya.id),
      isMostSaved: topSavedIds.has(abaya.id),
      isMostGifted: topGiftedIds.has(abaya.id)
    };

    await prisma.abaya.update({
      where: { id: abaya.id },
      data: updateData
    });
  }

  const likedThreshold = sortedByLiked[top10Percent - 1]?.likedScore || 0;
  const savedThreshold = sortedBySaved[top10Percent - 1]?.savedScore || 0;
  const giftThreshold = sortedByGift[top10Percent - 1]?.giftScore || 0;

  await prisma.badgeCalculation.create({
    data: {
      totalAbayas: abayas.length,
      mostLikedCount: topLikedIds.size,
      mostSavedCount: topSavedIds.size,
      mostGiftedCount: topGiftedIds.size,
      thresholds: {
        likedThreshold,
        savedThreshold,
        giftThreshold,
        top10PercentCount: top10Percent
      }
    }
  });

  return {
    success: true,
    totalAbayas: abayas.length,
    mostLikedCount: topLikedIds.size,
    mostSavedCount: topSavedIds.size,
    mostGiftedCount: topGiftedIds.size,
    thresholds: {
      likedThreshold,
      savedThreshold,
      giftThreshold
    }
  };
}
