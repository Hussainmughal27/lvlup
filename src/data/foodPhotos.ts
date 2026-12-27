import { assetUrl } from '../utils/assetUrl';

/** Photos by exact food name. Files go in public/media/food. A food without one shows its emoji. */
const FOOD_PHOTOS: Record<string, string> = {};

export const foodPhoto = (name: string): string | null =>
  FOOD_PHOTOS[name] ? assetUrl(`media/food/${FOOD_PHOTOS[name]}`) : null;
