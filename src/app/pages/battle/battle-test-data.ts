// API responses for the specs
export const poison = {key: 'poison', name: 'Poisoned', damageType: 'poison', stacks: 2, turnsLeft: 3};
export const bleeding = {key: 'bleeding', name: 'Bleeding', damageType: 'bleeding', stacks: 1, turnsLeft: 1};

const announcement = (text: string) => ({text, parts: [{text}]});

export const strike = {key: 'unarmed_strike', name: 'Unarmed Strike', description: 'A plain punch', announcement: announcement('You use Unarmed Strike.'), inventoryItemId: null, disabled: false};
export const potion = {key: 'use_item', name: 'Health Potion', description: 'Heals 20 HP', descriptionParts: [{text: 'Heals '}, {text: '20 HP', damageType: 'healing'}], announcement: announcement('You use Health Potion.'), inventoryItemId: 'item-7', disabled: false};
export const flee = {key: 'flee', name: 'Flee', description: 'Run away', announcement: announcement('You flee.'), inventoryItemId: null, disabled: false};

export function battleData(values: object = {}) {
  return {
    id: 1,
    status: 'ongoing',
    endReason: null,
    turn: 3,
    player: {id: 'p', name: 'Alice', level: 4, hp: 62, maxHp: 100, icon: null, conditions: []},
    opponent: {id: 'o', name: 'Fire Snake', level: 5, hp: 49, maxHp: 100, icon: null, conditions: []},
    availableActions: [strike, potion, flee],
    log: [{turn: 2, lines: [{text: 'Earlier.'}]}],
    ...values,
  };
}

export function fighters(playerHp: number, opponentHp: number, playerConditions: object[] = [], opponentConditions: object[] = []) {
  return {
    player: {hp: playerHp, conditions: playerConditions},
    opponent: {hp: opponentHp, conditions: opponentConditions},
  };
}

// The lines of the turn. The first is the one the player's move announced.
export const used = strike.announcement;
export const told = [
  {text: 'One.', parts: [{text: 'One', damageType: 'poison'}, {text: '.'}]},
  {text: 'Two.', parts: [{text: 'Two.'}]},
  {text: 'Three.', parts: [{text: 'Three.'}]},
];

export function turnData(first = used) {
  return {
    battle: battleData({
      turn: 4,
      player: {...battleData().player, hp: 57},
      opponent: {...battleData().opponent, hp: 38},
      log: [{turn: 2, lines: [{text: 'Earlier.'}]}, {turn: 3, lines: [first, ...told]}],
    }),
    events: [
      {...first, ...fighters(62, 49)},
      {...told[0], ...fighters(62, 40, [], [poison])},
      {...told[1], ...fighters(62, 38, [], [poison])},
      {...told[2], ...fighters(57, 38, [bleeding], [poison])},
    ],
  };
}

export const death = {
  xpLost: 40, levelBefore: 4, levelAfter: 4, itemsLost: [{name: 'Torch', quantity: 1, text: 'a Torch'}], amuletUsed: null, diedAt: '2026-12-25T02:00:00Z',
};
