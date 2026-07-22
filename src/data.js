const asset = (name) => `/assets/${name}`;

export const objects = {
  rock: {
    id: 'rock', name: 'Rock', type: 'Resource', tier: 0, image: asset('rock.png'),
    description: 'A dependable island stone: heavy, heat-safe, and useful in almost every early build.',
    madeWith: [], outputs: ['stone-hammer', 'campfire', 'stone-oven', 'mortar-pestle', 'kiln'],
  },
  leaves: {
    id: 'leaves', name: 'Leaves', type: 'Resource', tier: 0, image: asset('leaves.png'),
    description: 'Fresh leaves for insulation, kindling, wrapping, and simple natural recipes.',
    madeWith: [], outputs: ['campfire', 'field-basket', 'field-pack'],
  },
  hammer: {
    id: 'hammer', name: 'Hammer', type: 'Tool', tier: 0, image: asset('hammer.png'),
    description: 'A weathered hand tool found on the island. Still good enough to shape a first shelter.',
    madeWith: [], outputs: ['workbench', 'anvil', 'cookpot', 'blueprint-desk', 'copper-wire'],
  },
  sand: {
    id: 'sand', name: 'Sand', type: 'Resource', tier: 0, image: asset('sand.png'),
    description: 'Fine shore sand for casting, polishing, filtering, and making glass.',
    madeWith: [], outputs: ['glass-lens', 'kiln', 'glass-flask'],
  },
  scrap: {
    id: 'scrap', name: 'Scrap Metal', type: 'Resource', tier: 0, image: asset('scrap-metal.png'),
    description: 'Bent, rusted, and still full of useful edges, plates, and fasteners.',
    madeWith: [], outputs: ['anvil', 'cookpot', 'garden-roaster'],
  },
  onion: {
    id: 'onion', name: 'Onion', type: 'Food', tier: 0, image: asset('onion.png'),
    description: 'A sharp island onion that adds depth to anything warmed over a fire.',
    madeWith: [], outputs: ['camp-stew'],
  },
  wood: {
    id: 'wood', name: 'Wood', type: 'Resource', tier: 0, image: asset('wood.png'),
    description: 'Dry split wood for fuel, structures, tool handles, and work surfaces.',
    madeWith: [], outputs: ['campfire', 'workbench', 'drying-rack', 'stone-hammer', 'charcoal', 'mortar-pestle', 'garden-roaster', 'smokehouse'],
  },
  vine: {
    id: 'vine', name: 'Vine', type: 'Resource', tier: 0, image: asset('vine.png'),
    description: 'Long flexible fibers that twist into surprisingly strong bindings.',
    madeWith: [], outputs: ['rope', 'field-basket', 'stone-hammer'],
  },
  berries: {
    id: 'berries', name: 'Berries', type: 'Food', tier: 0, image: asset('berries.png'),
    description: 'Small wild berries: tart fresh, excellent preserved.',
    madeWith: [], outputs: ['berry-preserves'],
  },
  potato: {
    id: 'potato', name: 'Potato', type: 'Food', tier: 0, image: asset('potato.png'),
    description: 'A humble root that becomes a filling meal with steady heat.',
    madeWith: [], outputs: ['camp-stew', 'oven-potato'],
  },
  sap: {
    id: 'sap', name: 'Tree Sap', type: 'Resource', tier: 0, image: asset('tree-sap.png'),
    description: 'Sticky amber sap for sealing, sweetening, and preserving.',
    madeWith: [], outputs: ['berry-preserves', 'repair-resin'],
  },
  water: {
    id: 'water', name: 'Water', type: 'Resource', tier: 0, image: asset('water.png'),
    description: 'Fresh spring water for food, mixtures, cooling, and cleaning.',
    madeWith: [], outputs: ['camp-stew'],
  },
  salt: {
    id: 'salt', name: 'Salt', type: 'Resource', tier: 0, image: asset('salt.png'),
    description: 'Coarse sea salt gathered from warm tidal pools.',
    madeWith: [], outputs: ['camp-stew', 'berry-preserves'],
  },
  paper: {
    id: 'paper', name: 'Paper', type: 'Item', tier: 0, image: asset('paper.png'),
    description: 'A precious dry sheet for plans, notes, and careful experiments.',
    madeWith: [], outputs: ['blueprint-desk'],
  },
  shell: {
    id: 'shell', name: 'Shell', type: 'Resource', tier: 0, image: asset('shell.png'),
    description: 'A tough sea shell that can be shaped into a scoop, edge, or ornament.',
    madeWith: [], outputs: ['field-basket'],
  },
  clay: {
    id: 'clay', name: 'Island Clay', type: 'Resource', tier: 0, image: asset('clay.png'),
    description: 'Dense riverbank clay that holds a shape and hardens into heat-safe structures.',
    madeWith: [], outputs: ['kiln'],
  },
  'copper-ore': {
    id: 'copper-ore', name: 'Copper Ore', type: 'Resource', tier: 0, image: asset('copper-ore.png'),
    description: 'Dark island stone streaked with workable copper and bright mineral veins.',
    madeWith: [], outputs: ['copper-wire'],
  },
  'island-herbs': {
    id: 'island-herbs', name: 'Island Herbs', type: 'Resource', tier: 0, image: asset('island-herbs.png'),
    description: 'Aromatic leaves and flowers whose oils help preserve, bind, and protect.',
    madeWith: [], outputs: ['repair-resin'],
  },
  rope: {
    id: 'rope', name: 'Rope', type: 'Item', tier: 1, image: asset('rope.png'),
    description: 'Twisted island vine made into reliable binding.',
    madeWith: ['vine'], outputs: ['field-basket', 'drying-rack', 'workbench', 'field-pack'],
  },
  'stone-hammer': {
    id: 'stone-hammer', name: 'Stone Hammer', type: 'Tool', tier: 1, image: asset('stone-hammer.png'),
    description: 'A balanced stone head tied to a wooden grip for heavier building work.',
    madeWith: ['rock', 'wood', 'vine'], outputs: ['stone-oven', 'workbench', 'anvil'],
  },
  campfire: {
    id: 'campfire', name: 'Campfire', type: 'Station', tier: 1, image: asset('campfire.png'),
    description: 'A protected fire that makes warmth, food, and early heat-based crafting possible.',
    madeWith: ['rock', 'wood', 'leaves'], outputs: ['stone-oven', 'camp-stew', 'charcoal', 'cookpot'],
  },
  'field-basket': {
    id: 'field-basket', name: 'Field Basket', type: 'Item', tier: 1, image: asset('field-basket.png'),
    description: 'A light woven basket for bringing fragile finds home intact.',
    madeWith: ['vine', 'leaves', 'shell', 'rope'], outputs: ['field-pack'],
  },
  'camp-stew': {
    id: 'camp-stew', name: 'Camp Stew', type: 'Food', tier: 1, image: asset('camp-stew.png'),
    description: 'A hot, forgiving meal made from whatever the island provides.',
    madeWith: ['onion', 'potato', 'water', 'cookpot', 'salt', 'campfire'], outputs: [],
  },
  charcoal: {
    id: 'charcoal', name: 'Charcoal', type: 'Resource', tier: 1, image: asset('charcoal.png'),
    description: 'Slow-burn fuel that reaches the steady temperatures needed for advanced stations.',
    madeWith: ['wood', 'campfire'], outputs: ['kiln', 'smokehouse'],
  },
  'mortar-pestle': {
    id: 'mortar-pestle', name: 'Mortar & Pestle', type: 'Tool', tier: 1, image: asset('mortar-pestle.png'),
    description: 'A heavy stone bowl for crushing herbs and minerals into useful compounds.',
    madeWith: ['rock', 'wood'], outputs: ['repair-resin'],
  },
  'stone-oven': {
    id: 'stone-oven', name: 'Stone Oven', type: 'Station', tier: 2, image: asset('stone-oven.png'),
    description: 'A sturdy little oven, shaped from stone and clay, built to hold the fire’s heat.',
    note: 'Unlocks better heat-based crafts', rating: 2,
    madeWith: ['rock', 'stone-hammer', 'campfire'], outputs: ['anvil', 'kiln', 'garden-roaster', 'smokehouse'],
    blueprints: [
      { id: 'new-craft', name: 'New craft', description: '', kind: 'new' },
      { id: 'clay-kiln', name: 'Clay Kiln', description: 'A warm little oven made from clay' },
      { id: 'garden-roaster', name: 'Garden Roaster', description: 'A cozy outdoor cooker for garden gatherings' },
      { id: 'smokehouse', name: 'Smokehouse', description: 'A slow, steady chamber for preserving food' },
      { id: 'glass-furnace', name: 'Glass Furnace', description: 'A hotter craft station for shaping island glass' },
      { id: 'bakers-hearth', name: 'Baker’s Hearth', description: 'A broad stone hearth for larger batches' },
    ],
    traits: [
      { name: 'Heat Retention', value: 3, tone: 'success' },
      { name: 'Durability', value: 1, tone: 'neutral' },
      { name: 'Airflow', value: 2, tone: 'warning' },
      { name: 'Finish', value: 2, tone: 'warning' },
    ],
  },
  anvil: {
    id: 'anvil', name: 'Anvil', type: 'Station', tier: 2, image: asset('anvil.png'),
    description: 'A heavy working surface for reshaping salvaged metal into precise parts.',
    note: 'Unlocks stronger metal tools', rating: 2,
    madeWith: ['scrap', 'hammer', 'stone-hammer', 'stone-oven'], outputs: ['workbench', 'copper-wire', 'signal-lantern', 'navigators-compass'],
  },
  workbench: {
    id: 'workbench', name: 'Workbench', type: 'Station', tier: 2, image: asset('workbench.png'),
    description: 'A stable surface for joining parts, repairing equipment, and testing ideas.',
    note: 'Unlocks complex assemblies', rating: 2,
    madeWith: ['wood', 'hammer', 'rope', 'stone-hammer', 'anvil'], outputs: ['drying-rack', 'blueprint-desk', 'glass-flask', 'beacon-tower'],
  },
  cookpot: {
    id: 'cookpot', name: 'Cookpot', type: 'Tool', tier: 2, image: asset('cookpot.png'),
    description: 'A hammered metal pot that turns a campfire into a proper kitchen.',
    madeWith: ['scrap', 'hammer', 'campfire'], outputs: ['camp-stew'],
  },
  'berry-preserves': {
    id: 'berry-preserves', name: 'Berry Preserves', type: 'Food', tier: 2, image: asset('berry-preserves.png'),
    description: 'Sweet island fruit sealed away for a harder day.',
    madeWith: ['berries', 'sap', 'salt'], outputs: [],
  },
  'drying-rack': {
    id: 'drying-rack', name: 'Drying Rack', type: 'Station', tier: 3, image: asset('drying-rack.png'),
    description: 'A breezy raised frame for herbs, food, rope, and damp equipment.',
    madeWith: ['wood', 'rope', 'workbench'], outputs: ['repair-resin', 'smokehouse'],
  },
  kiln: {
    id: 'kiln', name: 'Clay Kiln', type: 'Station', tier: 3, image: asset('clay-kiln.png'),
    description: 'A hotter enclosed chamber for firing clay and softening glass.',
    note: 'Unlocks fired materials', rating: 2,
    madeWith: ['stone-oven', 'clay', 'rock', 'charcoal', 'sand'], outputs: ['glass-lens', 'glass-flask'],
  },
  'garden-roaster': {
    id: 'garden-roaster', name: 'Garden Roaster', type: 'Station', tier: 3, image: asset('garden-roaster.png'),
    description: 'A cozy outdoor cooker for garden gatherings.',
    madeWith: ['stone-oven', 'scrap', 'wood'], outputs: ['oven-potato'],
  },
  'field-pack': {
    id: 'field-pack', name: 'Field Pack', type: 'Item', tier: 3, image: asset('field-pack.png'),
    description: 'A reinforced carrier built for longer days away from camp.',
    madeWith: ['field-basket', 'rope', 'leaves'], outputs: [],
  },
  'blueprint-desk': {
    id: 'blueprint-desk', name: 'Blueprint Desk', type: 'Station', tier: 3, image: asset('blueprint-desk.png'),
    description: 'A dry place to turn scattered ideas into buildable plans.',
    madeWith: ['workbench', 'paper', 'hammer'], outputs: ['signal-lantern', 'navigators-compass'],
  },
  'copper-wire': {
    id: 'copper-wire', name: 'Copper Wire', type: 'Resource', tier: 3, image: asset('copper-wire.png'),
    description: 'Soft hammered copper drawn into a flexible conductor for precise mechanisms.',
    madeWith: ['copper-ore', 'anvil', 'hammer'], outputs: ['signal-lantern', 'navigators-compass'],
  },
  'glass-lens': {
    id: 'glass-lens', name: 'Glass Lens', type: 'Item', tier: 4, image: asset('glass-lens.png'),
    description: 'A thick island-made lens with imperfect but useful focus.',
    madeWith: ['sand', 'kiln'], outputs: ['signal-lantern', 'navigators-compass'],
  },
  'repair-resin': {
    id: 'repair-resin', name: 'Repair Resin', type: 'Item', tier: 4, image: asset('repair-resin.png'),
    description: 'A flexible sealant made more durable through patient drying.',
    madeWith: ['sap', 'island-herbs', 'mortar-pestle', 'drying-rack'], outputs: ['signal-lantern', 'beacon-tower'],
  },
  'oven-potato': {
    id: 'oven-potato', name: 'Oven Potato', type: 'Food', tier: 4, image: asset('oven-potato.png'),
    description: 'Crisp at the edge, soft inside, and worth the wait.',
    madeWith: ['potato', 'garden-roaster'], outputs: [],
  },
  'glass-flask': {
    id: 'glass-flask', name: 'Glass Flask', type: 'Item', tier: 4, image: asset('glass-flask.png'),
    description: 'A sealed hand-blown vessel for carrying lamp oil and delicate mixtures.',
    madeWith: ['sand', 'kiln', 'workbench'], outputs: ['beacon-tower'],
  },
  smokehouse: {
    id: 'smokehouse', name: 'Smokehouse', type: 'Station', tier: 4, image: asset('smokehouse.png'),
    description: 'A dark timber chamber that turns steady smoke into long-lasting provisions.',
    note: 'Unlocks preserved expedition food', rating: 3,
    madeWith: ['charcoal', 'drying-rack', 'stone-oven', 'wood'], outputs: [],
  },
  'signal-lantern': {
    id: 'signal-lantern', name: 'Signal Lantern', type: 'Tool', tier: 5, image: asset('signal-lantern.png'),
    description: 'A bright sheltered signal for exploring after dark.',
    madeWith: ['glass-lens', 'repair-resin', 'blueprint-desk', 'copper-wire', 'anvil'], outputs: ['beacon-tower'],
  },
  'navigators-compass': {
    id: 'navigators-compass', name: 'Navigator’s Compass', type: 'Tool', tier: 5, image: asset('navigators-compass.png'),
    description: 'A carefully balanced island compass built to guide expeditions beyond familiar shores.',
    madeWith: ['copper-wire', 'glass-lens', 'blueprint-desk', 'anvil'], outputs: ['beacon-tower'],
  },
  'beacon-tower': {
    id: 'beacon-tower', name: 'Beacon Tower', type: 'Station', tier: 6, image: asset('beacon-tower.png'),
    description: 'A permanent coastal signal that combines light, navigation, and durable island engineering.',
    note: 'Marks the island for distant explorers', rating: 3,
    madeWith: ['signal-lantern', 'navigators-compass', 'glass-flask', 'repair-resin', 'workbench'], outputs: [],
  },
};

function assertSymmetricLinks(graph) {
  for (const object of Object.values(graph)) {
    for (const outputId of object.outputs || []) {
      const output = graph[outputId];
      if (!output) throw new Error(`Unknown output link: ${object.id} -> ${outputId}`);
      if (!output.madeWith?.includes(object.id)) {
        throw new Error(`Asymmetric object link: ${object.id} -> ${outputId}`);
      }
    }

    for (const ingredientId of object.madeWith || []) {
      const ingredient = graph[ingredientId];
      if (!ingredient) throw new Error(`Unknown ingredient link: ${ingredientId} -> ${object.id}`);
      if (!ingredient.outputs?.includes(object.id)) {
        throw new Error(`Asymmetric object link: ${ingredientId} -> ${object.id}`);
      }
    }
  }
}

assertSymmetricLinks(objects);

export const tiers = [
  { label: 'Island finds', ids: ['rock', 'leaves', 'hammer', 'sand', 'scrap', 'onion', 'wood', 'vine', 'berries', 'potato', 'sap', 'water', 'salt', 'paper', 'shell', 'clay', 'copper-ore', 'island-herbs'] },
  { label: 'Tier 1', ids: ['rope', 'stone-hammer', 'campfire', 'field-basket', 'camp-stew', 'charcoal', 'mortar-pestle'] },
  { label: 'Tier 2', ids: ['stone-oven', 'anvil', 'workbench', 'cookpot', 'berry-preserves'] },
  { label: 'Tier 3', ids: ['drying-rack', 'kiln', 'garden-roaster', 'field-pack', 'blueprint-desk', 'copper-wire'] },
  { label: 'Tier 4', ids: ['glass-lens', 'repair-resin', 'oven-potato', 'glass-flask', 'smokehouse'] },
  { label: 'Tier 5', ids: ['signal-lantern', 'navigators-compass'] },
  { label: 'Tier 6', ids: ['beacon-tower'] },
];

export function getObject(id) {
  return objects[id];
}

export function outputsFor(id) {
  return Object.values(objects).filter((object) => object.madeWith?.includes(id));
}
