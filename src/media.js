import heroFjord from "./assets/images/kaldra_hero_fjord_1797601021694.jpg";
import suiteInterior from "./assets/images/kaldra_suite_interior_1797601021219.jpg";
import diningHearth from "./assets/images/kaldra_dining_hearth_1797601024819.jpg";
import saunaFjord from "./assets/images/kaldra_sauna_fjord_1797601023339.jpg";
import fjordExcursion from "./assets/images/kaldra_fjord_excursion_1797601026683.jpg";
import nightStarlight from "./assets/images/kaldra_night_starlight_1797601028034.jpg";
import { isSafeMediaSource } from "./hotelEngine";

// Every photo ID maps to one of our bespoke architectural photographs with
// curated focal crops (objectPosition) so each view feels distinct.
export const MEDIA = {
  // Cover & Home Panorama
  cover: { url: heroFjord, pos: "50% 48%", label: "Lodge facade above the water at dawn" },
  salon: { url: suiteInterior, pos: "50% 45%", label: "Timber suite facing misty peaks" },
  swim: { url: saunaFjord, pos: "50% 52%", label: "Cedar sauna and basalt plunge pool" },
  sunset: { url: nightStarlight, pos: "50% 55%", label: "Twilight glow across the lower pier" },
  night: { url: nightStarlight, pos: "50% 45%", label: "Starlight above the lodge and timber pier" },

  // Day chapters
  "dawn-0": { url: suiteInterior, pos: "38% 50%", label: "Morning light over slate hearth and linen bed" },
  "dawn-1": { url: diningHearth, pos: "50% 62%", label: "Artisanal sourdough and beeswax candles at breakfast" },
  "dawn-2": { url: heroFjord, pos: "72% 45%", label: "Morning mist clearing below the cantilevered terrace" },
  "dawn-3": { url: fjordExcursion, pos: "50% 42%", label: "Waterfall and granite ridge across the cove" },
  garden: { url: heroFjord, pos: "26% 64%", label: "Silver birch and pine slope overlooking the water" },
  "dusk-0": { url: saunaFjord, pos: "36% 58%", label: "Steaming basalt plunge pool above dark water" },
  "dusk-1": { url: diningHearth, pos: "22% 45%", label: "Beeswax taper candles beside the panoramic window" },
  "dusk-2": { url: nightStarlight, pos: "30% 52%", label: "Warm amber hearth windows glowing at supper" },
  "dusk-3": { url: diningHearth, pos: "62% 68%", label: "Stoneware plates with seasonal tasting menu" },

  // Lodge Story
  "house-0": { url: heroFjord, pos: "65% 48%", label: "Cantilevered cedar and slate wings" },
  "house-1": { url: nightStarlight, pos: "28% 48%", label: "Timber facade glowing at dusk" },
  "house-2": { url: heroFjord, pos: "80% 55%", label: "Weathered boardwalk steps anchored in cliff granite" },
  "house-3": { url: suiteInterior, pos: "55% 42%", label: "Brushed timber joinery and frameless glass" },

  // Dining & Bars
  "food-0": { url: diningHearth, pos: "50% 56%", label: "The Hearth Room oak table laid for morning service" },
  "food-1": { url: nightStarlight, pos: "35% 60%", label: "Evening lounge glowing along the terrace" },
  "food-2": { url: diningHearth, pos: "60% 72%", label: "Chef tasting plate with wild herbs" },
  "food-3": { url: diningHearth, pos: "34% 48%", label: "Evening tasting table by candlelight" },

  // Sauna & Wellness
  "spa-0": { url: saunaFjord, pos: "56% 48%", label: "Wood-fired cedar sauna overlooking the horizon" },
  "spa-1": { url: saunaFjord, pos: "76% 58%", label: "Stacked birchwood beside the cedar sauna deck" },
  "spa-2": { url: saunaFjord, pos: "30% 62%", label: "Cantilevered dark basalt thermal plunge pool" },
  "spa-3": { url: suiteInterior, pos: "18% 66%", label: "Warm slate hearth and birch logs" },

  // Pier & Excursions
  "shore-0": { url: fjordExcursion, pos: "26% 64%", label: "Weathered timber pier and calm cove" },
  "shore-1": { url: saunaFjord, pos: "34% 60%", label: "Steel swim ladder into deep water" },
  "shore-2": { url: fjordExcursion, pos: "54% 66%", label: "Wooden launch moored beside the jetty" },
  "shore-3": { url: nightStarlight, pos: "58% 72%", label: "Lantern-lit timber pier at twilight" },

  "trip-0": { url: fjordExcursion, pos: "52% 62%", label: "Private wooden launch on glassy water" },
  "trip-1": { url: diningHearth, pos: "56% 68%", label: "Foraged herbs and artisanal sourdough" },
  "trip-2": { url: heroFjord, pos: "20% 42%", label: "High mountain ridges above the sanctuary" },
  "trip-3": { url: heroFjord, pos: "46% 52%", label: "Approach along the cliffside boardwalk" },
  "extra-0": { url: nightStarlight, pos: "26% 50%", label: "Timber gable illuminated under night stars" },
  "extra-1": { url: suiteInterior, pos: "58% 48%", label: "Unhurried mornings facing panoramic glass" },
  "extra-2": { url: fjordExcursion, pos: "62% 38%", label: "Cascading waterfall down sheer granite" },
  "extra-3": { url: diningHearth, pos: "44% 55%", label: "Candlelit seven-course hearth supper" },

  // Guides & Journal
  "journey-0": { url: fjordExcursion, pos: "16% 56%", label: "Timber boathouse along the quiet shore" },
  "journey-1": { url: heroFjord, pos: "18% 36%", label: "High valley peaks and scenic passes" },
  "journey-2": { url: fjordExcursion, pos: "65% 42%", label: "Granite walls and cascading falls" },
  "journey-3": { url: nightStarlight, pos: "74% 58%", label: "Dusk reflection across the shoreline" },
  "postcards-0": { url: fjordExcursion, pos: "55% 60%", label: "Launch resting on mirror-still water" },
  "postcards-1": { url: suiteInterior, pos: "64% 56%", label: "Oatmeal linen and wool beside the corner window" },
  "postcards-2": { url: heroFjord, pos: "68% 44%", label: "Three generations of timber craft" },
  "postcards-3": { url: saunaFjord, pos: "52% 50%", label: "Cool summer mist rising over the sauna" },
  "dispatch-0": { url: diningHearth, pos: "55% 65%", label: "Rye sourdough, cultured butter and wild berries" },
  "dispatch-1": { url: fjordExcursion, pos: "44% 48%", label: "Reading the granite walls from the water" },
  "dispatch-2": { url: saunaFjord, pos: "28% 66%", label: "Stepping into clear water off the basalt ledge" },
  "dispatch-3": { url: heroFjord, pos: "32% 55%", label: "Birch slope and fern ledges below the main house" },
  "letters-0": { url: diningHearth, pos: "30% 56%", label: "Sourdough hearth loaves and amber beeswax" },
  "letters-1": { url: fjordExcursion, pos: "48% 68%", label: "Varnished mahogany hull moored at the pier" },
  "letters-2": { url: suiteInterior, pos: "20% 58%", label: "Split Otta slate around the cast-iron stove" },
  "letters-3": { url: heroFjord, pos: "14% 62%", label: "Silver birch trunks against the mist" },
  "notes-0": { url: diningHearth, pos: "64% 62%", label: "Stoneware and linen table details" },
  "notes-1": { url: fjordExcursion, pos: "34% 70%", label: "Coiled hemp mooring lines on timber planks" },
  "notes-2": { url: suiteInterior, pos: "42% 45%", label: "Floor-to-ceiling frameless glass facing the mountains" },
  "notes-3": { url: nightStarlight, pos: "50% 50%", label: "Evening stillness over the water" },

  // Rooms
  "room-bjork-0": { url: suiteInterior, pos: "52% 48%", label: "Timber bedroom overlooking the mist" },
  "room-bjork-1": { url: heroFjord, pos: "22% 62%", label: "Birch slope outside the veranda" },
  "room-bjork-2": { url: saunaFjord, pos: "72% 56%", label: "Cedar deck and private terrace" },
  "room-bekk-0": { url: suiteInterior, pos: "28% 52%", label: "Cast-iron woodstove and slate hearth" },
  "room-bekk-1": { url: fjordExcursion, pos: "66% 40%", label: "Glacial stream valley view" },
  "room-bekk-2": { url: diningHearth, pos: "24% 48%", label: "Candlelit writing desk" },
  "room-lyng-0": { url: suiteInterior, pos: "66% 52%", label: "Oak bed and handwoven wool throw" },
  "room-lyng-1": { url: heroFjord, pos: "74% 48%", label: "West ledge boardwalk above the slope" },
  "room-lyng-2": { url: nightStarlight, pos: "28% 54%", label: "Warm twilight balcony" },
  "room-stein-0": { url: suiteInterior, pos: "42% 46%", label: "Frameless glass framing the cliffs" },
  "room-stein-1": { url: saunaFjord, pos: "34% 62%", label: "Raw dark basalt stonework" },
  "room-stein-2": { url: heroFjord, pos: "58% 52%", label: "Cliffside terrace perched above deep water" },
  "room-skygge-0": { url: suiteInterior, pos: "56% 42%", label: "Corner panorama suite" },
  "room-skygge-1": { url: heroFjord, pos: "42% 44%", label: "Morning light drifting through the valley" },
  "room-skygge-2": { url: diningHearth, pos: "46% 56%", label: "Private oak dining table" },
  "room-nord-0": { url: heroFjord, pos: "66% 46%", label: "Upper cantilever facing open water" },
  "room-nord-1": { url: suiteInterior, pos: "36% 50%", label: "Timber salon and slate fireplace" },
  "room-nord-2": { url: nightStarlight, pos: "52% 38%", label: "Private roof deck under starlight" },
  "room-varde-0": { url: nightStarlight, pos: "28% 44%", label: "Upper timber gables glowing at night" },
  "room-varde-1": { url: suiteInterior, pos: "50% 48%", label: "Primary bedroom facing the peaks" },
  "room-varde-2": { url: fjordExcursion, pos: "50% 34%", label: "High granite peaks rising above the valley" },
  "room-kaldra-0": { url: heroFjord, pos: "64% 48%", label: "West wing cantilevered over the cliff" },
  "room-kaldra-1": { url: suiteInterior, pos: "48% 46%", label: "Main bedroom and hearth salon" },
  "room-kaldra-2": { url: saunaFjord, pos: "44% 54%", label: "Private cantilevered basalt plunge pool" },
};

// Curated architectural library exposed inside Room Media Studio & Hero picker
export const CURATED_MEDIA_LIBRARY = [
  { id: "cover", labelEn: "Architectural Dawn Facade", labelAr: "واجهة الفندق عند الفجر" },
  { id: "salon", labelEn: "Signature Suite Interior", labelAr: "داخل الجناح الفاخر" },
  { id: "swim", labelEn: "Infinity Plunge & Spa Deck", labelAr: "المسبح والسبا البانورامي" },
  { id: "sunset", labelEn: "Starlight & Evening Pier", labelAr: "الإطلالة المسائية تحت النجوم" },
  { id: "food-0", labelEn: "Candlelit Dining Salon", labelAr: "قاعة الطعام والمطبخ الفاخر" },
  { id: "shore-0", labelEn: "Private Waterfront Cove", labelAr: "الشاطئ والمرفأ الخاص" },
  { id: "room-stein-0", labelEn: "Panoramic Glass Suite", labelAr: "جناح الزجاج البانورامي" },
  { id: "room-kaldra-2", labelEn: "Private Plunge Terrace", labelAr: "شرفة المسبح الخاص" },
  { id: "dawn-1", labelEn: "Artisanal Morning Table", labelAr: "مائدة الإفطار الصباحي" },
  { id: "house-3", labelEn: "Timber & Stone Joinery", labelAr: "تفاصيل الخشب والحجر الطبيعي" },
  { id: "trip-0", labelEn: "Private Boat Excursion", labelAr: "رحلة القارب الخاصة" },
  { id: "night", labelEn: "Nocturnal Sanctuary", labelAr: "الملاذ الليلي المضيء" },
];

export function isExternalOrDataUrl(value) {
  return (
    typeof value === "string" &&
    (value.startsWith("https://") ||
      value.startsWith("http://") ||
      value.startsWith("data:image/"))
  );
}

export function mediaOf(id) {
  if (typeof id === "string" && id.trim()) {
    const trimmed = id.trim();
    if (MEDIA[trimmed]) return MEDIA[trimmed];
    if (isExternalOrDataUrl(trimmed) && isSafeMediaSource(trimmed)) {
      return {
        url: trimmed,
        pos: "50% 50%",
        label: "Hotel photograph",
        isCustom: true,
      };
    }
  }
  return MEDIA.cover;
}

export function src(id) {
  return mediaOf(id).url;
}
