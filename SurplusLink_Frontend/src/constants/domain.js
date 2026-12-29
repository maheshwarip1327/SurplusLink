// Exact enum values aligned with SurplusLink_Backend Mongoose schemas
export const RESOURCE_CATEGORIES = [
  'Food',
  'Clothes',
  'Books',
  'Educational Supplies',
  'Household Essentials',
  'Others',
];

export const RESOURCE_UNITS = [
  'Kg',
  'Grams',
  'Litres',
  'Packets',
  'Packs',
  'Pieces',
  'Pairs',
  'Dozen',
  'Sets',
  'Boxes',
  'Bottles',
  'Bundles',
  'Notebooks',
  'Books',
  'Kits',
];

export const PUBLIC_ROLES = ['Donor', 'Receiver', 'Volunteer'];

export const REPORT_REASONS = [
  'Expired or Spoiled Item',
  'Misleading Quantity or Description',
  'Unsafe Packaging / Hygiene Concern',
  'Duplicate or Spam Listing',
  'Unresponsive Donor Location',
  'Other Safety Issue',
];

export const CATEGORY_META = {
  Food: {
    accent: '#136345',
    tint: '#DCF0E5',
    image: '/images/cat-food.jpg',
    unitHint: 'Kg, Packets, Litres',
    desc: 'Fresh meals, dry grains, bakery surplus, and sealed pantry staples.',
  },
  Clothes: {
    accent: '#D46B27',
    tint: '#FBE8D8',
    image: '/images/cat-clothes.jpg',
    unitHint: 'Pieces, Pairs, Bundles',
    desc: 'Clean seasonal garments, winterwear, footwear, and blankets.',
  },
  Books: {
    accent: '#15382A',
    tint: '#E2ECE6',
    image: '/images/cat-books.jpg',
    unitHint: 'Books, Sets, Boxes',
    desc: 'Textbooks, reference volumes, children’s storybooks, and novels.',
  },
  'Educational Supplies': {
    accent: '#B87414',
    tint: '#FCF0D6',
    image: '/images/cat-books.jpg',
    unitHint: 'Notebooks, Packs, Sets',
    desc: 'Notebooks, stationery kits, backpacks, and classroom tools.',
  },
  'Household Essentials': {
    accent: '#2D5A47',
    tint: '#E6EFEA',
    image: '/images/civic-supplies.jpg',
    unitHint: 'Boxes, Bottles, Packs',
    desc: 'Hygiene kits, kitchenware, linens, solar lamps, and detergents.',
  },
  Others: {
    accent: '#8D4925',
    tint: '#F5E7DD',
    image: '/images/hero-pantry.jpg',
    unitHint: 'Pieces, Boxes, Sets',
    desc: 'Medical mobility aids, baby gear, and community event supplies.',
  },
};

export function getCategoryImage(category, customImage) {
  if (customImage && String(customImage).trim()) return customImage;
  return CATEGORY_META[category]?.image || '/images/civic-supplies.jpg';
}
