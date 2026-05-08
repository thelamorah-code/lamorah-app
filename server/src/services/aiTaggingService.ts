const COLORS = ['Black', 'Navy', 'Burgundy', 'Ivory', 'Grey', 'Emerald', 'Dusty Rose', 'Camel'];
const FABRICS = ['Crepe', 'Nidha', 'Chiffon', 'Silk', 'Velvet', 'Linen', 'Jersey'];
const STYLES = ['Classic', 'Modern', 'Kimono', 'Wrap', 'Butterfly', 'Closed', 'Open Front'];
const CUTS = ['A-Line', 'Straight Cut', 'Flared', 'Fitted', 'Oversized'];
const SLEEVE_TYPES = ['Regular', 'Bell Sleeve', 'Batwing', 'Kaftan', 'Kimono Sleeve', 'Cuffed'];
const OCCASIONS = ['Everyday', 'Occasion', 'Travel', 'Couture'];
const EMBROIDERY = ['none', 'light', 'moderate', 'heavy'];
const LUXURY = ['simple', 'moderate', 'luxury'];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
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
}

export const aiTaggingService = {
  async analyzeImage(imagePath: string): Promise<AiTagResult> {
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));

    const color = pick(COLORS);
    const fabric = pick(FABRICS);
    const style = pick(STYLES);
    const cut = pick(CUTS);
    const sleeve = pick(SLEEVE_TYPES);
    const occasion = pick(OCCASIONS);
    const embroidery = pick(EMBROIDERY);
    const openClosed = Math.random() > 0.5 ? 'open' : 'closed';
    const luxury = pick(LUXURY);

    const name = `${color} ${fabric} ${style} Abaya`;

    const description =
      `A ${luxury} ${openClosed}-front ${style.toLowerCase()} abaya crafted in ${fabric.toLowerCase()} ` +
      `with a ${cut.toLowerCase()} silhouette and ${sleeve.toLowerCase()} sleeves. ` +
      `${embroidery !== 'none' ? `Features ${embroidery} embroidery detailing. ` : ''}` +
      `Perfect for ${occasion.toLowerCase()} occasions.`;

    return {
      suggestedName: name,
      color,
      fabric,
      style,
      cut,
      sleeveType: sleeve,
      occasion,
      embroideryLevel: embroidery,
      openClosed,
      luxuryLevel: luxury,
      description,
      suggestedCategory: occasion,
    };
  },
};
