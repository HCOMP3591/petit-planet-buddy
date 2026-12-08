'use strict';
// Builds data/*.json from the cross-checked research tables in research/ (not shipped).
// Facts only: names, places, times, ingredients. Each entry records how many sources agree.
const fs = require('fs');
const path = require('path');
const R = (f) => path.join(__dirname, '..', 'research', f);
const D = (f) => path.join(__dirname, '..', 'data', f);
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const write = (f, v) => { fs.mkdirSync(path.dirname(D(f)), { recursive: true }); fs.writeFileSync(D(f), JSON.stringify(v, null, 1) + '\n'); };

const TIME = { 'any time': 'any', 'all day': 'any', daytime: 'day', nighttime: 'night' };
const seasons = (s) => (!s || /year/i.test(s) ? [] : s.toLowerCase().split(/,\s*|\s+and\s+/).map((x) => x.trim()));
const weather = (w) => (!w || /any|all/i.test(w) ? 'any' : /rain/i.test(w) ? 'rain' : /snow/i.test(w) ? 'snow' : 'any');

// ---------- fish: petitplanetwiki (139) cross-checked with GameRant (115) ----------
const FISH_KO = { 'Golden Threadfin Bream': '실꼬리돔', 'Blackspot Tuskfish': '검은점호박돔', 'Silver Pomfret': '병어', 'Longtail Butterfly Ray': '긴꼬리나비가오리', 'Regal Tang': '남양쥐돔', Moonfish: '문피시' };
const HABITAT = { 'Coastal Waters': 'sea', River: 'river', 'Mountain Lake': 'mountain-lake', 'Lowland Lake': 'lowland-lake', 'Waterfall Downstream': 'waterfall' };
function fishRegion(zone, gr) {
  if (gr) {
    const m = /\((.+)\)/.exec(gr.habitat); const r = m ? m[1] : '';
    if (/Islet Specialty, Hexia/.test(r)) return { region: 'islet', zone: 'H83' };
    if (/Islet Specialty, Taffeh/.test(r)) return { region: 'islet', zone: 'T31' };
    if (/Islets/.test(r)) return { region: 'islet' };
    if (/Hexia/.test(r)) return { region: 'hexia' };
    if (/Taffeh/.test(r)) return { region: 'taffeh' };
    return { region: 'all' };
  }
  if (/Snowfall/.test(zone)) return { region: 'snowfall' };
  if (/Islet/.test(zone)) return { region: 'islet' };
  return { region: 'all' };
}
const wiki = JSON.parse(fs.readFileSync(R('fish-wiki.json'), 'utf8'));
const gr = new Map(JSON.parse(fs.readFileSync(R('fish-gr.json'), 'utf8')).map((f) => [f.name, f]));
const fish = wiki.map((f) => {
  const [group, zone] = f.habitat.split(' / ');
  const g = gr.get(f.name);
  const habitat = HABITAT[group];
  let conflict = null;
  if (g) {
    const gGroup = g.habitat.replace(/\s*\(.*$/, '');
    if (gGroup !== group) conflict = `habitat: ${group} / ${gGroup}`;
  }
  const e = {
    id: 'fish-' + slug(f.name), names: { en: f.name }, habitat, ...fishRegion(zone, g),
    time: TIME[f.time.toLowerCase()] || 'any', weather: weather(f.weather), seasons: seasons(f.season),
    rarity: (f.rarity || '').toLowerCase() || null, price: f.price || null, size: f.size || null,
    sources: g ? 2 : 1,
  };
  if (FISH_KO[f.name]) e.names.ko = FISH_KO[f.name];
  if (conflict) e.conflict = conflict;
  return e;
});

// ---------- bugs: petitplanet.tools (96, checked in game Dec 7) cross-checked with petitplanet.life ----------
const LIFE = new Set(`Aurora Swallowtail|Azure Metallic Hedge Blue|Banded Skimmer|Black Chafer Beetle|Blue Riverdamselfly|Common Bluebottle|Bombardier Beetle|Bumblebee|Butterfly Dragonfly|Cape Honey Bee|Coffee Clearwing Moth|Common Flangetail|Common Mapwing|Common Red Stag Beetle|Common Yellow Swallowtail|Constable Butterfly|Crimson Marsh Glider|Crimson Tip|Dark Stag Beetle|Dung Beetle|Elephant Hawk Moth|Empress Butterfly|Firefly|Five-Bar Swordtail|Forest Caterpillar Hunter|Ghostly Silkmoth|Giant Flower Beetle|Giant Helicopter Damselfly|Goliath Beetle|Green Flat-Horned Leaf Beetle|Green Tortoise Beetle|Green-Banded Urania|Ground Beetle|Guava Skipper|Harvester Ant|Helena Morpho|Honey Bee|Honeypot Ant|Hummingbird Hawkmoth|Indigo Beetle|Jade Baron|Jewel Beetle|Kabuto Beetle|Leopard Gecko|Mantis|Metallic Wood-Boring Beetle|Milu Stag Beetle|Moon Moth|Morgan's Sphinx Moth|Oleander Hawk Moth|Orchid Mantis|Owl Butterfly|Red False Acraea|Red-Necked Longhorn Beetle|Redbase Jezebel|Rimmed Window Firefly|Savagei Stag Beetle|Silk Moth|Six-Spot Ground Beetle|Sixbar Swordtail|Small Tortoiseshell|Squeaking Silkmoth|Sunset Moth|Common Tiger|Unicolored Scarab Beetle|Veil Hook Moth|Wandering Glider|White-Lipped Snail|Stinky Giant Mountain Ant|Rosalia Longhorn Beetle|Candy Red Pill Millipede|Snowy Window Firefly|Yeti Isopod|Yellow-Headed Yellowjacket|Jupiter Isopod|Odorous House Ant|Satin Moth|Spider Wasp|Corrugated Leaf Beetle|Clown Isopod|Dark Bee|Scarlet Skimmer|Woolly Aphid|Metallic Comb-Clawed Beetle`.split('|'));
const LIFE_WINTER_ONLY = new Set(['Stinky Giant Mountain Ant', 'Candy Red Pill Millipede', 'Jupiter Isopod', 'Butterfly Dragonfly', 'Dark Bee', 'Scarlet Skimmer', 'Corrugated Leaf Beetle', "Morgan's Sphinx Moth"]);
const BUG_KO = { 'Kabuto Beetle': '장수풍뎅이', 'Ground Beetle': '명주딱정벌레', 'Common Tiger': '호랑얼룩나비', Mantis: '사마귀', 'Orchid Mantis': '난초사마귀', 'Crimson Marsh Glider': '진홍날개잠자리', 'Honey Bee': '꿀벌' };
const SPOT = { 'In the air': 'air', 'Near flowers': 'flowers', 'Tree trunks': 'trunks', Grassland: 'grass', 'Near shrubs': 'shrubs', 'By rivers': 'river', 'Rocks and ore': 'rocks', 'Near crops': 'crops', 'Near cliffs': 'cliffs' };
const bugs = fs.readFileSync(R('bugs-tools.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [name, where, reg, time, w, s, rarity, price] = line.split('\t');
  const unconfirmed = reg.endsWith('?');
  const region = reg.replace('?', '').toLowerCase() || 'all';
  const [lo, hi] = price.split('-').map(Number);
  const e = {
    id: 'bug-' + slug(name), names: { en: name }, spot: SPOT[where], region: region === 'islets' ? 'islet' : region,
    time: TIME[time.toLowerCase()] || 'any', weather: w || 'any', seasons: s ? s.split(',') : [],
    rarity, price: [lo, hi], sources: LIFE.has(name) ? 2 : 1,
  };
  if (unconfirmed) e.unconfirmed = true;
  if (LIFE_WINTER_ONLY.has(name)) e.conflict = 'season: winter+spring / winter';
  if (BUG_KO[name]) e.names.ko = BUG_KO[name];
  return e;
});

// ---------- ingredients ----------
// Korean names are the game's own terms as shown on Korean fan sites (gamewith ko, petitplanet-korea.kr).
const ING = {
  // specific items
  apple: ['Apple', '사과', 'fruit'], avocado: ['Avocado', '아보카도', 'fruit'], blueberry: ['Blueberry', '블루베리', 'fruit'],
  'cactus-fruit': ['Cactus Fruit', '선인장 열매', 'fruit'], 'dragon-fruit': ['Dragon Fruit', '용과', 'fruit'], mango: ['Mango', '망고', 'fruit'],
  melon: ['Melon', '멜론', 'fruit'], 'passion-fruit': ['Passion Fruit', '패션프루트', 'fruit'], pineapple: ['Pineapple', '파인애플', 'fruit'],
  plum: ['Plum', '자두', 'fruit'], strawberry: ['Strawberry', '딸기', 'fruit'],
  cabbage: ['Cabbage', '양배추', 'vegetable'], carrot: ['Carrot', '당근', 'vegetable'], cucumber: ['Cucumber', '오이', 'vegetable'],
  eggplant: ['Eggplant', '가지', 'vegetable'], garlic: ['Garlic', '마늘', 'vegetable'], pepper: ['Pepper', '고추', 'vegetable'],
  potato: ['Potato', '감자', 'vegetable'], tomato: ['Tomato', '토마토', 'vegetable'], corn: ['Corn', '옥수수', 'vegetable'],
  'bamboo-shoot': ['Bamboo Shoot', '죽순', null], mushroom: ['Mushroom', '버섯', null],
  rice: ['Rice', '쌀', 'grain'], wheat: ['Wheat', '밀', 'grain'],
  meat: ['Meat', '고기', 'animal'], egg: ['Egg', '달걀', 'animal'], milk: ['Milk', '우유', 'animal'],
  crab: ['Crab', '게', 'seafood'], lobster: ['Lobster', '랍스터', 'seafood'], shrimp: ['Shrimp', '새우', 'seafood'],
  'sea-urchin': ['Sea Urchin', '성게', 'seafood'], shellfish: ['Shellfish', '조개류', 'seafood'],
  'freshwater-fish': ['Freshwater Fish', '민물고기', 'fish'], 'saltwater-fish': ['Saltwater Fish', '바닷물고기', 'fish'],
  flower: ['Flower', '꽃', null],
  // categories
  fruit: ['Fruit', '과일류', null], vegetable: ['Vegetable', '야채류', null], grain: ['Grain', '곡물류', null],
  fish: ['Fish', '어류', null], seafood: ['Seafood', '해산물', null], animal: ['Animal Ingredient', '동물성 식재료', null],
  plant: ['Plant Ingredient', '식물성 식재료', null],
  'red-fruit': ['Red Fruit', '빨간 과일', null], 'yellow-fruit': ['Yellow Fruit', '노란 과일', null], 'green-fruit': ['Green Fruit', '초록 과일', null],
  'blue-fruit': ['Blue Fruit', '파란 과일', null], 'green-vegetable': ['Green Vegetable', '초록 야채', null],
  'red-vegetable': ['Red Vegetable', '빨간 야채', null], 'yellow-vegetable': ['Yellow Vegetable', '노란 야채', null],
};
const CATEGORY = new Set(['fruit', 'vegetable', 'grain', 'fish', 'seafood', 'animal', 'plant', 'red-fruit', 'yellow-fruit', 'green-fruit', 'blue-fruit', 'green-vegetable', 'red-vegetable', 'yellow-vegetable']);
// Where it comes from (only where every source agrees on the kind of thing it is).
const FROM = { fruit: 'harvest', vegetable: 'harvest', grain: 'harvest', fish: 'fishing', seafood: 'seafood', animal: null };
const ingredients = Object.entries(ING).map(([id, [en, ko, parent]]) => {
  const e = { id: 'ing-' + id, names: { en, ko }, kind: CATEGORY.has(id) ? 'category' : 'item' };
  if (parent) e.parent = 'ing-' + parent;
  const from = FROM[parent] || FROM[id];
  if (from) e.from = from;
  if (['mushroom', 'flower', 'bamboo-shoot'].includes(id)) e.from = 'forage';
  return e;
});
const ALIAS = { 'shore-dweller': 'seafood', 'animal ingredient': 'animal', 'plant ingredient': 'plant', 'plant ingredients': 'plant', 'animal ingredients': 'animal', chili: 'pepper', 'chili pepper': 'pepper' };
function ingId(word) {
  const w = word.trim().toLowerCase().replace(/s$/, (m, i, s) => (/(shellfish|grass)$/.test(s) ? m : ''));
  const k = ALIAS[w] || ALIAS[word.trim().toLowerCase()] || slug(w);
  if (!ING[k]) throw new Error('unknown ingredient: ' + word);
  return 'ing-' + k;
}
function parseSlot(s) {
  const m = /^(\d+)\s+(.*)$/.exec(s.trim());
  const qty = m ? +m[1] : 1;
  let body = m ? m[2] : s.trim(), grade = null;
  const gm = /^(Strange or Plump|Rare|Gold-grade)\s+/.exec(body);
  if (gm) { grade = { 'Strange or Plump': 'plump', Rare: 'rare', 'Gold-grade': 'gold' }[gm[1]]; body = body.slice(gm[0].length); }
  const any = body.split(/\s+or\s+/).map((x) => x.replace(/^(Strange or Plump|Rare|Gold-grade)\s+/, '')).map(ingId);
  return grade ? { qty, any, grade } : { qty, any };
}

// ---------- recipes: games.gg (153) cross-checked with GameRant (152) and Game-M (150) ----------
const REC_KO = {
  'Aromatic Fruit Tea': '향긋한 과일차', 'Blissful Floral & Fruit Tea': '햇살 과일 꽃차', 'Carrot & Meat Stew': '당근 고기 스튜', 'Catch of the Day Soup': '제철 생선탕',
  'Country-Side Congee': '시골식 죽', 'Crab & Clam Stir-Fry': '조개 볶음', 'Fruit-Infused Fish Stew': '과일 생선 스튜', 'Fruity Seafood Laksa': '생과일 해산물 락사',
  'Full Sail Shrimp & Fish Soup': '멋쟁이 생선 새우탕', 'Grain Porridge': '곡물죽', 'Mushroom & Fish Broth': '버섯 생선 수프', 'Mushroom Soup': '버섯 수프',
  'Seafood Congee': '해물죽', 'Sea Urchin Lobster Bisque': '성게 랍스터 수프', 'Shellfish Congee': '조개죽', 'Steamed Eggs with Meat Patty': '다진 고기 달걀찜',
  'Steamed Seafood': '해물찜', 'Tomato Braised Fish': '토마토 생선탕', 'Tomato Lobster Bisque': '토마토 랍스터 수프', 'Veggie Stir-Fry': '채소 볶음',
  'Dazzling Juice': '눈부신 주스', 'Flower Fruit Claypot Milk': '꽃과일 단지 우유', 'Fruit & Veggie Juice': '그린 주스', 'Pinecarrot Blaze': '불꽃 로로',
  'Tranquil Fruity Rice Brew': '달콤 쌀과자 감주', 'Veggie Rice Yogurt': '달콤 쌀 요거트', 'Cloud-Froth Wheat Milk': '몽글몽글 귀리 우유',
  'Fruit-Crusted Baked Fish': '바삭 과일 생선구이', 'Grilled Fish & Veggies': '채소 생선구이', 'Pineapple Fish Skewers': '파인애플 생선 꼬치 조림',
  'Fish Baked Clay Pot Rice': '생선 도리아', 'Seafood Clay Pot Rice': '해물 도리아', 'Tomato Potato Cakes': '토마토 해시브라운 구이', 'Wheat Cake': '통밀 케이크',
  'Baked Rice Pudding': '구운 쌀 푸딩', 'Jumbo Fish Temaki': '대형 연어 마끼', 'Crystal Fish Rice': '영롱한 물고기찜 덮밥', 'Shrimp & Fish Tempura': '돌돌 새우 물고기튀김',
  'Spicy Salsa Wrap': '살사 소스 매콤 부리토', 'Chakalaka Clam Chowder': '차카조개 수프', 'Simmered Fish and Bamboo Soup': '푹 끓인 생선탕',
  'Rare Crab & Spring Bamboo Broth': '진귀한 게살 죽순탕', 'Tomato & Bamboo Shoot Borscht': '토마토 죽순 홍송탕', 'Fruity Wheat Milk': '만향과 오트밀크',
  'Hexian Rice & Wheat Juice': '헤샤 쌀보리 우유', 'Hexian Fruity Rice Drink': '헤샤 과일 감주', 'Vibrant Veggie Juice': '알록달록 채소 착즙 주스',
  'Hexian Fruit Blend': '헤샤 열매 한 잔', 'Seared Seafood Platter': '생선·새우·조개구이', 'Fried Fish & Tomato Pizza': '토마토 생선튀김 피자',
  'Seaside Skewers': '해안풍 꼬치구이', 'Mushroom, Fruit, & Veggie Skewer': '버섯 채소 과일 꼬치', 'Fruity Popcorn': '과일맛 팝콘',
  'Bamboo Apple Slushie': '대나무 사과 슬러시', "Forager's Salad": '천연 샐러드', 'Crispy Stuffed Eggplant': '바삭한 가지 튀김',
  'Four Seasons Soup': '사계절 채소 과일 수프', 'Veggie Soba': '시골식 채소국수',
};
const REC_CONFLICT = {
  'Dreamy Dragon Lava Cake': 'GameRant: no grade on Dragon Fruit', 'Blissful Floral & Fruit Tea': 'GameRant lists 2 Flowers',
  'Fruity Rice Cake Trio': 'Game-M: Rare Rice', 'Seasonal Veggie BBQ Party': 'Game-M: Cucumber instead of Corn',
  'Jumbo Fish Temaki': 'Game-M: Rare Rice, plain fish', 'Seaside Skewers': 'Game-M: Rare Seafood', 'Seafood Clay Pot Rice': 'Game-M: Rare Seafood',
  'Seafood Combo Noodle Soup': 'Game-M: Rare Seafood', 'Waffle Fruit Tea': 'Game-M: Fruit instead of Apple', 'Baa-rilliant Cake': 'Game-M: Fruit instead of Apple',
};
const TOOL = { 'Cooking Pot': 'pot', Blender: 'blender', Oven: 'oven' };
const recG = JSON.parse(fs.readFileSync(R('rec-g.json'), 'utf8'));
const rName = (s) => s.toLowerCase().replace(/country-style/, 'country-side').replace(/[^a-z]/g, '');
const recR = new Set(JSON.parse(fs.readFileSync(R('rec-r.json'), 'utf8')).map((x) => rName(x.name)));
const recM = new Set(JSON.parse(fs.readFileSync(R('rec-m.json'), 'utf8')).map((x) => rName(x.name)));
const recipes = recG.map((r) => {
  const e = {
    id: 'dish-' + slug(r.name), names: { en: r.name }, category: r.category === 'freestyle' ? 'free' : r.category,
    tool: TOOL[r.tool], ingredients: r.ingredients.map(parseSlot),
    sources: 1 + (recR.has(rName(r.name)) ? 1 : 0) + (recM.has(rName(r.name)) ? 1 : 0),
  };
  if (REC_KO[r.name]) e.names.ko = REC_KO[r.name];
  if (REC_CONFLICT[r.name]) e.conflict = REC_CONFLICT[r.name];
  return e;
});

// ---------- neighbors ----------
// Korean roles: petitplanet-korea.kr shows the first ten; the rest are plain translations.
const ROLE_KO = {
  Cultivator: '농사 전문가', 'Battle Beetle Trainer': '곤충 조련사', Hatmaker: '모자 상인', 'Action Actor': '액션 배우', 'Hot Spring Innkeeper': '온천 여관 주인',
  'Adventure Guide': '탐험 가이드', 'Starsea Patrol Officer': '별바다 순찰대원', 'Agriculture Student': '농학과 학생', Gemsmith: '보석 장인', 'Plushie Designer': '인형 디자이너',
  'Mystic Scholar': '신비학자', Shopkeeper: '상점 주인', 'Life Coordinator': '생활 코디네이터', 'Curator of the Omni-Gallery': '만물 갤러리 큐레이터',
  'Starsea Racer': '별바다 레이서', Composer: '작곡가',
};
const NB = JSON.parse(fs.readFileSync(R('neighbors-raw.json'), 'utf8'));
const recByName = new Map(recipes.map((r) => [rName(r.names.en), r.id]));
const giftRef = (name) => { const id = recByName.get(rName(name)); return id ? { dish: id, en: name } : { en: name }; };
const neighbors = NB.wiki.map((n) => {
  const g = NB.gamerant[n.name] || {}, c = NB.calc[n.name] || [];
  const loves = new Map();
  for (const x of g.loves || []) loves.set(rName(x), { ...giftRef(x), src: ['gamerant'] });
  for (const x of c) { const k = rName(x.replace(/^Hexia /, '')); if (loves.has(k)) loves.get(k).src.push('calc'); else loves.set(rName(x), { ...giftRef(x), src: ['calc'] }); }
  const e = {
    id: 'npc-' + slug(n.name), names: { en: n.name }, role: n.role, origin: n.origin ? n.origin.toLowerCase().replace(/\s+/g, '-') : null,
    join: n.join, birthday: n.birthday || (n.name === 'Trixie' ? '04-01' : null),
    loves: [...loves.values()].sort((a, b) => b.src.length - a.src.length), likes: g.likes || [], dislikes: g.dislikes || [],
  };
  if (NB.ko[n.name]) e.names.ko = NB.ko[n.name];
  if (n.role) e.roles = { en: n.role, ko: ROLE_KO[n.role] };
  delete e.role;
  return e;
});

// ---------- game facts ----------
const game = {
  // Daily reset is 06:00 server time; there is no weekly reset (petitplanet.tools, game8, outputlag).
  resetHour: 6,
  servers: [{ id: 'asia', utc: 8 }, { id: 'america', utc: -5 }, { id: 'europe', utc: 1 }, { id: 'tw', utc: 8 }],
  dayStart: 6, nightStart: 18,
  bond: { max: 8, unlocks: { 3: 'movein', 4: 'photo', 5: 'outfit', 6: 'decor', 7: 'hangout', 8: 'title' }, giftsPerDay: 1, chatsPerDay: 1 },
  regions: ['hexia', 'taffeh', 'norvan', 'pashah'],
};
const dailyTasks = {
  resetHour: 6,
  tasks: [
    { id: 'd-quests', names: { en: 'Daily requests', ko: '일일 의뢰', zh: '每日委托', ja: 'デイリー依頼' } },
    { id: 'd-chat', names: { en: 'Chat with neighbors', ko: '이웃과 대화', zh: '和邻居聊天', ja: '住人とおしゃべり' } },
    { id: 'd-gift', names: { en: 'Give each neighbor a gift', ko: '이웃에게 선물', zh: '给邻居送礼', ja: '住人にプレゼント' } },
    { id: 'd-crops', names: { en: 'Water and harvest crops', ko: '작물 물 주기·수확', zh: '浇水和收获', ja: '水やり・収穫' } },
    { id: 'd-shop', names: { en: 'Check restocked shops', ko: '상점 재입고 확인', zh: '查看商店补货', ja: 'ショップの再入荷チェック' } },
    { id: 'd-voyage', names: { en: 'Starsea voyage', ko: '별바다 항해', zh: '星海航行', ja: '星海の航海' } },
    { id: 'd-cook', names: { en: 'Try a new dish', ko: '새 요리 시도', zh: '尝试新料理', ja: '新しい料理に挑戦' } },
  ],
};

write('collection/fish.json', fish);
write('collection/bugs.json', bugs);
write('ingredients.json', ingredients);
write('recipes.json', recipes);
write('neighbors.json', neighbors);
write('game.json', game);
write('daily-tasks.json', dailyTasks);
const today = new Date().toISOString().slice(0, 10);
const prev = fs.existsSync(D('manifest.json')) ? JSON.parse(fs.readFileSync(D('manifest.json'), 'utf8')) : {};
write('manifest.json', { schema: 1, dataVersion: (prev.game === 'petit-planet' ? prev.dataVersion : 0) + 1, updated: today, game: 'petit-planet', communityData: true });
const ko = (a) => a.filter((x) => x.names.ko).length;
console.log(`fish ${fish.length} (2 sources: ${fish.filter((f) => f.sources > 1).length}, ko ${ko(fish)})`);
console.log(`bugs ${bugs.length} (2 sources: ${bugs.filter((f) => f.sources > 1).length}, ko ${ko(bugs)})`);
console.log(`recipes ${recipes.length} (3 sources: ${recipes.filter((f) => f.sources === 3).length}, ko ${ko(recipes)}, conflicts ${recipes.filter((r) => r.conflict).length})`);
console.log(`neighbors ${neighbors.length} (ko ${ko(neighbors)}), ingredients ${ingredients.length}`);
