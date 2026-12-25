// API responses for the specs
export const poison = {key: 'poison', name: 'Poisoned', stacks: 2, turnsLeft: 3};
export const bleeding = {key: 'bleeding', name: 'Bleeding', stacks: 1, turnsLeft: 1};

export const strike = {key: 'unarmed_strike', name: 'Unarmed Strike', description: 'A plain punch', inventoryItemId: null, disabled: false};
export const potion = {key: 'use_item', name: 'Health Potion', description: 'Heals 20 HP', inventoryItemId: 'item-7', disabled: false};
export const flee = {key: 'flee', name: 'Flee', description: 'Run away', inventoryItemId: null, disabled: false};

export function battleData(values: object = {}) {
  return {
    id: 'battle-1',
    status: 'ongoing',
    endReason: null,
    turn: 3,
    player: {id: 'p', name: 'Alice', level: 4, hp: 62, maxHp: 100, icon: null, conditions: []},
    opponent: {id: 'o', name: 'Fire Snake', level: 5, hp: 49, maxHp: 100, icon: null, conditions: []},
    availableActions: [strike, potion, flee],
    log: [{turn: 2, lines: ['Earlier.']}],
    ...values,
  };
}

export function fighters(playerHp: number, opponentHp: number, playerConditions: object[] = [], opponentConditions: object[] = []) {
  return {
    player: {hp: playerHp, conditions: playerConditions},
    opponent: {hp: opponentHp, conditions: opponentConditions},
  };
}

export function turnData() {
  return {
    battle: battleData({
      turn: 4,
      player: {...battleData().player, hp: 57},
      opponent: {...battleData().opponent, hp: 38},
      log: [{turn: 2, lines: ['Earlier.']}, {turn: 3, lines: ['One.', 'Two.', 'Three.']}],
    }),
    events: [
      {text: 'One.', ...fighters(62, 40, [], [poison])},
      {text: 'Two.', ...fighters(62, 38, [], [poison])},
      {text: 'Three.', ...fighters(57, 38, [bleeding], [poison])},
    ],
  };
}
