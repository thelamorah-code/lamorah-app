const FABRICS_CONFIDENT = ['Crepe', 'Nidha', 'Chiffon', 'Silk', 'Velvet', 'Linen'];
const STYLES = ['Classic', 'Modern', 'Open Front', 'Wrap', 'Kimono'];
const CUTS = ['A-Line', 'Straight Cut', 'Flared', 'Fitted'];
const SLEEVE_TYPES = ['Regular', 'Bell Sleeve', 'Batwing', 'Kaftan Sleeve', 'Cuffed'];
const EMBROIDERY = ['none', 'none', 'none', 'light', 'moderate', 'heavy'];
const LUXURY = ['simple', 'moderate', 'moderate', 'luxury'];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickFabric(): { fabric: string; confident: boolean } {
  const confident = Math.random() > 0.4;
  if (confident) {
    return { fabric: pick(FABRICS_CONFIDENT), confident: true };
  }
  return { fabric: 'Unknown', confident: false };
}

function buildLuxuryTitle(
  color: string,
  fabric: string,
  style: string,
  sleeve: string,
  embroidery: string,
  openClosed: string,
  occasion: string,
): string {
  const colorPart = color !== 'Unknown' ? color : 'Classic';
  const fabricPart = fabric !== 'Unknown' ? ` ${fabric}` : '';
  const embPart = embroidery !== 'none' ? ` with ${embroidery === 'heavy' ? 'Richly' : embroidery === 'moderate' ? 'Delicately' : ''} Embroidered Sleeves` : '';
  const sleeveFeature = sleeve !== 'Regular' && embroidery === 'none' ? ` with ${sleeve}` : '';
  const openPart = openClosed === 'open' ? 'Open ' : '';

  const templates = [
    `Elegant ${colorPart}${fabricPart} Abaya${embPart || sleeveFeature}`,
    `${colorPart}${fabricPart} ${style} Abaya${embPart}`,
    `Luxury ${openPart}${colorPart}${fabricPart} Abaya${sleeveFeature}`,
    `${occasion} ${colorPart}${fabricPart} Abaya${embPart || sleeveFeature}`,
    `${style} ${colorPart}${fabricPart} Abaya${embPart}`,
  ];

  return pick(templates);
}

export interface AiQualityFlags {
  flagPhoneOverlay: boolean;
  flagPriceOverlay: boolean;
  flagLowQuality: boolean;
  flagClutteredBackground: boolean;
  flagFaceVisible: boolean;
  flagColorLowConfidence: boolean;
  flagMissingPrice: boolean;
  flagMissingSeller: boolean;
}

export interface AiTagResult {
  suggestedName: string;
  color: string;
  fabric: string;
  style: string;
  cut: string;
  sleeveType: string;
  occasion: string;
  embroideryLevel: string;
  openClosed: string;
  luxuryLevel: string;
  description: string;
  suggestedCategory: string;
  qualityFlags: AiQualityFlags;
}

export const aiTaggingService = {
  async analyzeImage(_imagePath: string): Promise<AiTagResult> {
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));

    const { fabric, confident: fabricConfident } = pickFabric();

    // Most abayas are black — default to Black, occasionally low confidence
    const colorOptions = ['Black', 'Black', 'Black', 'Black', 'Unknown'];
    const color = pick(colorOptions);
    const colorLowConfidence = color === 'Unknown';

    const style = pick(STYLES);
    const cut = pick(CUTS);
    const sleeve = pick(SLEEVE_TYPES);
    const occasion = pick(['Everyday', 'Everyday', 'Everyday', 'Occasion', 'Travel', 'Couture']);
    const embroidery = pick(EMBROIDERY);
    const openClosed = Math.random() > 0.4 ? 'open' : 'closed';
    const luxury = pick(LUXURY);

    const suggestedName = buildLuxuryTitle(color, fabric, style, sleeve, embroidery, openClosed, occasion);

    const colorDesc = color !== 'Unknown' ? color.toLowerCase() : 'dark';
    const fabricDesc = fabric !== 'Unknown' ? ` crafted in ${fabric.toLowerCase()}` : '';
    const embDesc = embroidery !== 'none' ? ` Features ${embroidery} embroidery detailing.` : '';

    const description =
      `A ${luxury} ${openClosed}-front ${style.toLowerCase()} abaya${fabricDesc} ` +
      `with a ${cut.toLowerCase()} silhouette and ${sleeve.toLowerCase()} sleeves.` +
      `${embDesc} ` +
      `Perfect for ${occasion.toLowerCase()} occasions.`;

    const qualityFlags: AiQualityFlags = {
      flagPhoneOverlay: Math.random() < 0.25,
      flagPriceOverlay: Math.random() < 0.2,
      flagLowQuality: Math.random() < 0.15,
      flagClutteredBackground: Math.random() < 0.3,
      flagFaceVisible: Math.random() < 0.1,
      flagColorLowConfidence: colorLowConfidence || !fabricConfident,
      flagMissingPrice: true,
      flagMissingSeller: false,
    };

    return {
      suggestedName,
      color,
      fabric,
      style,
      cut,
      sleeveType: sleeve,
      occasion,
      embroideryLevel: embroidery,
      openClosed,
      luxuryLevel: luxury,
      description: description.trim(),
      suggestedCategory: occasion,
      qualityFlags,
    };
  },
};
