// Word pairs for Tangled. Each pair is two ordinary English words that get
// woven into one string. Pairs are grouped by the lengths the rounds need:
// round 1 is 3+3, round 2 is 3+4, and so on up to round 8 at 6+7. Every word
// here is common, concrete and spellable by any English reader; no proper
// nouns, no plurals of the same root, and the two words of a pair are never
// the same word twice.
export const PAIRS_BY_LENGTH = {
  '3-3': [
    ['CAT', 'DOG'], ['SUN', 'SKY'], ['PIG', 'COW'], ['HAT', 'CAP'],
    ['ANT', 'BEE'], ['FOX', 'OWL'], ['ICE', 'FOG'], ['TEA', 'CUP'],
    ['TOP', 'HAT'], ['BUS', 'CAR'], ['EGG', 'HAM'], ['PEN', 'INK'],
    ['MAP', 'BOX'], ['JAM', 'PIE'], ['NUT', 'FIG'], ['SEA', 'SKY'],
  ],
  '3-4': [
    ['SUN', 'MOON'], ['CAT', 'LION'], ['DOG', 'WOLF'], ['PIG', 'BARN'],
    ['BEE', 'HIVE'], ['FOX', 'WOLF'], ['ICE', 'SNOW'], ['TEA', 'MILK'],
    ['EGG', 'CAKE'], ['HAT', 'COAT'], ['KEY', 'LOCK'], ['MAP', 'ROAD'],
    ['BUS', 'STOP'], ['BED', 'LAMP'], ['SKY', 'STAR'], ['SEA', 'WAVE'],
    ['RED', 'ROSE'], ['JAM', 'TART'], ['SUN', 'STAR'], ['CAT', 'KITE'],
    ['DOG', 'BONE'], ['PIG', 'MUD'],
  ],
  '4-4': [
    ['FISH', 'BIRD'], ['LION', 'BEAR'], ['WOLF', 'DEER'], ['MOON', 'STAR'],
    ['BOOK', 'PAGE'], ['RAIN', 'SNOW'], ['WIND', 'FIRE'], ['GOLD', 'SILK'],
    ['SHIP', 'BOAT'], ['TREE', 'LEAF'], ['DOOR', 'WALL'], ['MILK', 'SOUP'],
    ['SONG', 'TUNE'], ['GAME', 'PLAY'], ['FROG', 'TOAD'], ['KITE', 'BALL'],
    ['RING', 'BELL'], ['CAKE', 'OVEN'], ['DICE', 'CARD'], ['DUCK', 'POND'],
    ['FROG', 'POND'], ['COAT', 'BOOT'],
  ],
  '4-5': [
    ['CAKE', 'BREAD'], ['KING', 'QUEEN'], ['DUCK', 'GOOSE'], ['COAT', 'SCARF'],
    ['FISH', 'OCEAN'], ['LION', 'TIGER'], ['MOON', 'LIGHT'], ['BOOK', 'STORY'],
    ['RAIN', 'CLOUD'], ['WIND', 'STORM'], ['GOLD', 'MONEY'], ['SONG', 'MUSIC'],
    ['GAME', 'BOARD'], ['STAR', 'NIGHT'], ['FIRE', 'WATER'], ['BIRD', 'EAGLE'],
    ['BEAR', 'HONEY'], ['FROG', 'RIVER'], ['SNOW', 'WINTER'], ['LEAF', 'AUTUMN'],
    ['DOOR', 'HOUSE'], ['MILK', 'CREAM'],
  ],
  '5-5': [
    ['APPLE', 'GRAPE'], ['LEMON', 'MANGO'], ['TIGER', 'HORSE'], ['EAGLE', 'SHARK'],
    ['OCEAN', 'RIVER'], ['NIGHT', 'LIGHT'], ['MUSIC', 'DANCE'], ['SUGAR', 'HONEY'],
    ['CLOUD', 'STORM'], ['PLANT', 'SEEDS'], ['BRICK', 'STONE'], ['CHAIR', 'TABLE'],
    ['WHEEL', 'HORSE'], ['HEART', 'SMILE'], ['GREEN', 'BLACK'], ['QUICK', 'BROWN'],
    ['HAPPY', 'JOLLY'], ['WATER', 'EARTH'], ['CANDY', 'SWEET'], ['GRAPE', 'PEACH'],
  ],
  '5-6': [
    ['BREAD', 'BUTTER'], ['APPLE', 'ORANGE'], ['TIGER', 'JUNGLE'], ['EAGLE', 'FALCON'],
    ['OCEAN', 'CORAL'], ['MUSIC', 'VIOLIN'], ['STORY', 'AUTHOR'], ['NIGHT', 'SHADOW'],
    ['SUGAR', 'COOKIE'], ['CLOUD', 'THUNDER'], ['PLANT', 'GARDEN'], ['BRICK', 'MARBLE'],
    ['GREEN', 'FOREST'], ['QUICK', 'RUNNER'], ['WATER', 'BOTTLE'], ['CANDY', 'TOFFEE'],
    ['LEMON', 'BANANA'], ['HAPPY', 'SUNSET'],
  ],
  '6-6': [
    ['PLANET', 'MARKET'], ['GARDEN', 'FLOWER'], ['BRIDGE', 'STREAM'], ['WINTER', 'SUMMER'],
    ['GOLDEN', 'SILVER'], ['LETTER', 'NUMBER'], ['BANANA', 'ORANGE'], ['PENCIL', 'CRAYON'],
    ['ROCKET', 'PLANET'], ['DRAGON', 'CASTLE'], ['SAILOR', 'PIRATE'], ['FARMER', 'MARKET'],
    ['BAKER', 'BUTTER'], ['SPIDER', 'INSECT'], ['TURTLE', 'RABBIT'], ['CAMERA', 'PHOTO'],
    ['MONKEY', 'JUNGLE'], ['BRIDGE', 'TUNNEL'],
  ],
  '6-7': [
    ['GARDEN', 'FLOWERS'], ['PLANET', 'JUPITER'], ['SECRET', 'MYSTERY'], ['LETTER', 'POSTMAN'],
    ['BANANA', 'PANCAKE'], ['DRAGON', 'WIZARD'], ['SAILOR', 'CAPTAIN'], ['FARMER', 'HARVEST'],
    ['BAKER', 'CUPCAKE'], ['SPIDER', 'NETWORK'], ['TURTLE', 'HABITAT'], ['MONKEY', 'BANANAS'],
    ['CAMERA', 'PICTURE'], ['BRIDGE', 'RAINBOW'], ['GOLDEN', 'RAINBOW'], ['WINTER', 'SNOWMAN'],
    ['PENCIL', 'DRAWING'], ['ROCKET', 'LAUNCH'],
  ],
};

// The length ladder: round i (0-based) uses PAIRS_BY_LENGTH[ROUND_LENGTHS[i]].
export const ROUND_LENGTHS = ['3-3', '3-4', '4-4', '4-5', '5-5', '5-6', '6-6', '6-7'];
export const TOTAL_ROUNDS = ROUND_LENGTHS.length;

// Pick a pair for a round. `used` holds "WORD1|WORD2" keys already played this
// game so a game never repeats a pair. Falls back to any pair of the length
// when the bucket runs out.
export function pickPair(roundIndex, used, rng) {
  const key = ROUND_LENGTHS[roundIndex];
  const bucket = PAIRS_BY_LENGTH[key];
  const fresh = bucket.filter(([a, b]) => !used.has(`${a}|${b}`) && !used.has(`${b}|${a}`));
  const pool = fresh.length > 0 ? fresh : bucket;
  const pair = pool[Math.floor(rng() * pool.length)];
  // Randomly flip which word is "red" and which is "blue".
  return rng() < 0.5 ? [pair[0], pair[1]] : [pair[1], pair[0]];
}
