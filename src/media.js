import heroFjord from "./assets/images/kaldra_hero_fjord_1797601021694.jpg";
import suiteInterior from "./assets/images/kaldra_suite_interior_1797601021219.jpg";
import diningHearth from "./assets/images/kaldra_dining_hearth_1797601024819.jpg";
import saunaFjord from "./assets/images/kaldra_sauna_fjord_1797601023339.jpg";
import fjordExcursion from "./assets/images/kaldra_fjord_excursion_1797601026683.jpg";
import nightStarlight from "./assets/images/kaldra_night_starlight_1797601028034.jpg";

// Every photo ID maps to one of our 6 bespoke KALDRA photographs with
// curated focal crops (objectPosition) so each architectural view feels distinct.
export const MEDIA = {
  // Cover & Home Panorama
  cover: { url: heroFjord, pos: "50% 48%", label: "KALDRA lodge above Aurlandsfjord at dawn" },
  salon: { url: suiteInterior, pos: "50% 45%", label: "Douglas fir suite facing misty peaks" },
  swim: { url: saunaFjord, pos: "50% 52%", label: "Cedar sauna and basalt plunge pool over the fjord" },
  sunset: { url: nightStarlight, pos: "50% 55%", label: "Twilight glow across the fjord and lower pier" },
  night: { url: nightStarlight, pos: "50% 45%", label: "Starlight above KALDRA lodge and timber pier" },

  // Day chapters
  "dawn-0": { url: suiteInterior, pos: "38% 50%", label: "Morning light over slate hearth and linen bed" },
  "dawn-1": { url: diningHearth, pos: "50% 62%", label: "Sourdough, cured char and beeswax candles at breakfast" },
  "dawn-2": { url: heroFjord, pos: "72% 45%", label: "Morning mist clearing below the cantilevered terrace" },
  "dawn-3": { url: fjordExcursion, pos: "50% 42%", label: "Waterfall and granite ridge across Aurlandsfjord" },
  garden: { url: heroFjord, pos: "26% 64%", label: "Silver birch and pine slope overlooking the water" },
  "dusk-0": { url: saunaFjord, pos: "36% 58%", label: "Steaming basalt plunge pool above dark fjord water" },
  "dusk-1": { url: diningHearth, pos: "22% 45%", label: "Beeswax taper candles beside the misty fjord window" },
  "dusk-2": { url: nightStarlight, pos: "30% 52%", label: "Warm amber hearth windows glowing at supper" },
  "dusk-3": { url: diningHearth, pos: "62% 68%", label: "Stoneware plates with wild lingonberries and char" },

  // Lodge Story
  "house-0": { url: heroFjord, pos: "65% 48%", label: "Cantilevered cedar and slate wings above the fjord" },
  "house-1": { url: nightStarlight, pos: "28% 48%", label: "Timber facade glowing at dusk above the landing" },
  "house-2": { url: heroFjord, pos: "80% 55%", label: "Weathered boardwalk steps anchored in cliff granite" },
  "house-3": { url: suiteInterior, pos: "55% 42%", label: "Brushed Douglas fir joinery and frameless fjord glass" },

  // Dining & Bars
  "food-0": { url: diningHearth, pos: "50% 56%", label: "The Hearth Room oak table laid for morning service" },
  "food-1": { url: nightStarlight, pos: "35% 60%", label: "Boathouse Bar glowing along the lower timber pier" },
  "food-2": { url: diningHearth, pos: "60% 72%", label: "Cured Arctic char with lingonberries and dill" },
  "food-3": { url: diningHearth, pos: "34% 48%", label: "Evening tasting table by candlelight" },

  // Sauna & Wellness
  "spa-0": { url: saunaFjord, pos: "56% 48%", label: "Wood-fired cedar sauna overlooking Aurlandsfjord" },
  "spa-1": { url: saunaFjord, pos: "76% 58%", label: "Stacked split birchwood beside the cedar sauna deck" },
  "spa-2": { url: saunaFjord, pos: "30% 62%", label: "Cantilevered dark basalt thermal plunge pool" },
  "spa-3": { url: suiteInterior, pos: "18% 66%", label: "Warm slate hearth and birch logs" },

  // Fjord Pier & Club
  "shore-0": { url: fjordExcursion, pos: "26% 64%", label: "Weathered timber pier and calm fjord cove" },
  "shore-1": { url: saunaFjord, pos: "34% 60%", label: "Steel swim ladder into deep glacial water" },
  "shore-2": { url: fjordExcursion, pos: "54% 66%", label: "Wooden launch Stella moored beside the jetty" },
  "shore-3": { url: nightStarlight, pos: "58% 72%", label: "Lantern-lit timber pier at twilight" },

  // Excursions & Offers
  "trip-0": { url: fjordExcursion, pos: "52% 62%", label: "Varnished mahogany launch Stella on glassy water" },
  "trip-1": { url: diningHearth, pos: "56% 68%", label: "Foraged lingonberries, herbs and sourdough" },
  "trip-2": { url: heroFjord, pos: "20% 42%", label: "High mountain ridges above Aurlandsfjord" },
  "trip-3": { url: heroFjord, pos: "46% 52%", label: "Approach along the cliffside boardwalk" },
  "extra-0": { url: nightStarlight, pos: "26% 50%", label: "Timber gable illuminated under Nordic stars" },
  "extra-1": { url: suiteInterior, pos: "58% 48%", label: "Unhurried mornings facing misty fjord walls" },
  "extra-2": { url: fjordExcursion, pos: "62% 38%", label: "Waterfall plunging down sheer fjord granite" },
  "extra-3": { url: diningHearth, pos: "44% 55%", label: "Candlelit seven-course hearth supper" },

  // Fjord Guides
  "journey-0": { url: fjordExcursion, pos: "16% 56%", label: "Timber boathouse along the quiet Undredal shore" },
  "journey-1": { url: heroFjord, pos: "18% 36%", label: "High valley peaks and snow-dusted passes near Flåm" },
  "journey-2": { url: fjordExcursion, pos: "65% 42%", label: "Granite walls and cascading falls of Nærøyfjord" },
  "journey-3": { url: nightStarlight, pos: "74% 58%", label: "Dusk reflection across the Aurland shoreline" },

  // Field Notes / Journal
  "postcards-0": { url: fjordExcursion, pos: "55% 60%", label: "Launch Stella resting on mirror-still water" },
  "postcards-1": { url: suiteInterior, pos: "64% 56%", label: "Oatmeal linen and wool beside the corner window" },
  "postcards-2": { url: heroFjord, pos: "68% 44%", label: "Three generations of timber craft above the fjord" },
  "postcards-3": { url: saunaFjord, pos: "52% 50%", label: "Cool summer mist rising over the fjord sauna" },
  "dispatch-0": { url: diningHearth, pos: "55% 65%", label: "Rye sourdough, cultured butter and wild berries" },
  "dispatch-1": { url: fjordExcursion, pos: "44% 48%", label: "Reading the granite walls from the water" },
  "dispatch-2": { url: saunaFjord, pos: "28% 66%", label: "Stepping into clear glacial water off the basalt ledge" },
  "dispatch-3": { url: heroFjord, pos: "32% 55%", label: "Birch slope and fern ledges below the main house" },
  "letters-0": { url: diningHearth, pos: "30% 56%", label: "Sourdough hearth loaves and amber beeswax" },
  "letters-1": { url: fjordExcursion, pos: "48% 68%", label: "Varnished mahogany hull moored at the pier" },
  "letters-2": { url: suiteInterior, pos: "20% 58%", label: "Split Otta slate around the cast-iron stove" },
  "letters-3": { url: heroFjord, pos: "14% 62%", label: "Silver birch trunks against the fjord mist" },
  "notes-0": { url: diningHearth, pos: "64% 62%", label: "Stoneware and linen table details" },
  "notes-1": { url: fjordExcursion, pos: "34% 70%", label: "Coiled hemp mooring lines on timber planks" },
  "notes-2": { url: suiteInterior, pos: "42% 45%", label: "Floor-to-ceiling frameless glass facing the mountains" },
  "notes-3": { url: nightStarlight, pos: "50% 50%", label: "Evening stillness over Aurlandsfjord" },

  // Rooms — 8 rooms x 3 gallery shots each, using varied architectural framing
  "room-bjork-0": { url: suiteInterior, pos: "52% 48%", label: "Bjørk Cabin timber bedroom overlooking the mist" },
  "room-bjork-1": { url: heroFjord, pos: "22% 62%", label: "Silver birch slope right outside the veranda" },
  "room-bjork-2": { url: saunaFjord, pos: "72% 56%", label: "Split birch firewood and cedar deck" },

  "room-bekk-0": { url: suiteInterior, pos: "28% 52%", label: "Bekk Cabin cast-iron woodstove and slate hearth" },
  "room-bekk-1": { url: fjordExcursion, pos: "66% 40%", label: "Glacial meltwater stream feeding the fjord" },
  "room-bekk-2": { url: diningHearth, pos: "24% 48%", label: "Beeswax candlelight at the writing desk" },

  "room-lyng-0": { url: suiteInterior, pos: "66% 52%", label: "Lyng Cabin oak bed and handwoven wool throw" },
  "room-lyng-1": { url: heroFjord, pos: "74% 48%", label: "West ledge boardwalk above the heather slope" },
  "room-lyng-2": { url: nightStarlight, pos: "28% 54%", label: "Warm twilight balcony looking down the fjord" },

  "room-stein-0": { url: suiteInterior, pos: "42% 46%", label: "Stein Suite frameless glass framing granite fjord walls" },
  "room-stein-1": { url: saunaFjord, pos: "34% 62%", label: "Raw dark basalt stonework and mist" },
  "room-stein-2": { url: heroFjord, pos: "58% 52%", label: "Cliffside terrace perched above deep water" },

  "room-skygge-0": { url: suiteInterior, pos: "56% 42%", label: "Skygge Suite corner panorama across Aurlandsfjord" },
  "room-skygge-1": { url: heroFjord, pos: "42% 44%", label: "Morning light drifting through the upper valley" },
  "room-skygge-2": { url: diningHearth, pos: "46% 56%", label: "Private oak table for unhurried morning coffee" },

  "room-nord-0": { url: heroFjord, pos: "66% 46%", label: "Nord Suite upper cantilever facing open western water" },
  "room-nord-1": { url: suiteInterior, pos: "36% 50%", label: "Douglas fir salon and slate fireplace" },
  "room-nord-2": { url: nightStarlight, pos: "52% 38%", label: "Private roof deck under Nordic starlight" },

  "room-varde-0": { url: nightStarlight, pos: "28% 44%", label: "Varde Suite glowing across the upper timber gables" },
  "room-varde-1": { url: suiteInterior, pos: "50% 48%", label: "Primary bedroom facing the snow-dusted peaks" },
  "room-varde-2": { url: fjordExcursion, pos: "50% 34%", label: "High granite peaks rising above the valley" },

  "room-kaldra-0": { url: heroFjord, pos: "64% 48%", label: "Kaldra Suite west wing cantilevered over the cliff" },
  "room-kaldra-1": { url: suiteInterior, pos: "48% 46%", label: "Main bedroom and hearth salon in brushed fir" },
  "room-kaldra-2": { url: saunaFjord, pos: "44% 54%", label: "Private cantilevered basalt plunge pool over the fjord" },
};

export function mediaOf(id) {
  return MEDIA[id] || MEDIA.cover;
}

export function src(id) {
  return mediaOf(id).url;
}
