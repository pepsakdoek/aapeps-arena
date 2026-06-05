/**
 * @fileoverview Core data models for the XCom Fantasy Roguelike game.
 */

export type UnitClass = 'Fighter' | 'Mage' | 'Assassin' | 'Enchanter';
export type TargetType = 'melee' | 'ranged' | 'support' | 'area' | 'self';
export type TileType = 'walkable' | 'obstacle' | 'encounter_trigger';

export interface StatusEffect {
    id: string;
    name: string;
    duration: number; // in turns
    type: 'buff' | 'debuff';
    onTick?: (unit: Unit) => void;
    onExpire?: (unit: Unit) => void;
}

export interface Item {
    id: string;
    name: string;
    type: 'weapon' | 'armor' | 'ring' | 'footwear' | 'consumable';
    baseValue: number;
    stats: { [key: string]: number };
}

export interface Skill {
    id: string;
    name: string;
    cooldown: number;
    currentCooldown: number;
    costType: 'none' | 'mp';
    baseCost: number;
    description: string;
    targetType: TargetType;
    range: number;
    unlockLevel: number;
    effectLogic: (caster: Unit, target: any, context: any) => any;
}

export interface PassiveNode {
    id: string;
    name: string;
    description: string;
    cost: number;
    prerequisites: string[];
    classRestricted?: UnitClass;
    effect: (unit: Unit) => void;
}

export interface Unit {
    id: string;
    name: string;
    charClass: UnitClass;
    maxHp: number;
    currentHp: number;
    maxMp: number;
    currentMp: number;
    level: number;
    xp: number;
    stats: {
        strength: number;
        intelligence: number;
        constitution: number;
        initiative: number;
        armor: number; // Percentage reduction
        magicResist: number;
    };
    points: {
        active: number;
        passive: number;
        attribute: number;
    };
    moveRange: number;
    visionRange: number;
    totalTU: number;
    currentTU: number;
    currentX: number;
    currentY: number;
    learnedSkills: Skill[];
    activePassives: string[];
    statusEffects: StatusEffect[];
    isStealthed?: boolean;
    equipment: {
        weapon: Item | null;
        armor: Item | null;
        rings: (Item | null)[];
        footwear: Item | null;
    };
}

export interface Tile {
    x: number;
    y: number;
    type: TileType;
    occupantId: string | null;
    isVisible: boolean;
    isExplored: boolean; // For Fog of War memory
}

export interface MapGrid {
    width: number;
    height: number;
    tiles: Tile[];
}

export const CLASS_TEMPLATES: Record<UnitClass, Partial<Unit>> = {
    Fighter: {
        maxHp: 25,
        maxMp: 0,
        stats: { strength: 14, intelligence: 4, constitution: 14, initiative: 8, armor: 10, magicResist: 5 },
        moveRange: 3,
        visionRange: 5,
        totalTU: 2,
        currentTU: 2
    },
    Mage: {
        maxHp: 15,
        maxMp: 30,
        stats: { strength: 4, intelligence: 16, constitution: 8, initiative: 12, armor: 0, magicResist: 15 },
        moveRange: 3,
        visionRange: 6,
        totalTU: 2,
        currentTU: 2
    },
    Assassin: {
        maxHp: 18,
        maxMp: 15,
        stats: { strength: 12, intelligence: 8, constitution: 10, initiative: 18, armor: 5, magicResist: 5 },
        moveRange: 4,
        visionRange: 7,
        totalTU: 2,
        currentTU: 2
    },
    Enchanter: {
        maxHp: 20,
        maxMp: 25,
        stats: { strength: 8, intelligence: 12, constitution: 12, initiative: 11, armor: 5, magicResist: 10 },
        moveRange: 3,
        visionRange: 5,
        totalTU: 2,
        currentTU: 2
    }
};

// --- Skills & Status Logic Helper ---

export const applyStatus = (unit: Unit, effect: StatusEffect) => {
    const existing = unit.statusEffects.find(e => e.id === effect.id);
    if (existing) {
        existing.duration = effect.duration; // Refresh
    } else {
        unit.statusEffects.push(effect);
    }
};

// --- Fighter Kit ---

export const fighterSkills: Skill[] = [
    {
        id: "power_strike",
        name: "Power Strike",
        cooldown: 2,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 1,
        unlockLevel: 1,
        targetType: 'melee',
        description: "Applies Vulnerable (Target takes 20% more phys damage).",
        effectLogic: (caster, target) => {
            const damage = Math.max(1, caster.stats.strength - (target.stats.armor || 0));
            applyStatus(target, { id: 'vulnerable', name: 'Vulnerable', duration: 2, type: 'debuff' });
            return { damage, message: `${caster.name} strikes for ${damage} and applies Vulnerable!` };
        }
    },
    {
        id: "shield_bash",
        name: "Shield Bash",
        cooldown: 3,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 1,
        unlockLevel: 1,
        targetType: 'melee',
        description: "Applies Stun (Target cannot act).",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'stun', name: 'Stunned', duration: 1, type: 'debuff' });
            return { damage: 5, message: `${caster.name} stuns ${target.name}!` };
        }
    },
    {
        id: "leap_strike",
        name: "Leap Strike",
        cooldown: 4,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 4,
        unlockLevel: 3,
        targetType: 'area',
        description: "Jumps to a tile and slows nearby enemies.",
        effectLogic: (caster, targetCoords, context) => {
            caster.currentX = targetCoords.x;
            caster.currentY = targetCoords.y;
            // Area logic simplified for prototype: targets units on/adjacent to landing
            return { message: `${caster.name} leaps and slows surroundings!` };
        }
    },
    {
        id: "battle_cry",
        name: "Battle Cry",
        cooldown: 6,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 0,
        unlockLevel: 6,
        targetType: 'self',
        description: "ULT: Berserk state. CC immunity, +30% Speed, -15% Armor.",
        effectLogic: (caster) => {
            applyStatus(caster, { id: 'berserk', name: 'Berserk', duration: 3, type: 'buff' });
            return { message: `${caster.name} enters a BERSERK RAGE!` };
        }
    }
];

// --- Mage Kit ---

export const mageSkills: Skill[] = [
    {
        id: "fireball",
        name: "Fireball",
        cooldown: 2,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 5,
        range: 5,
        unlockLevel: 1,
        targetType: 'ranged',
        description: "Applies Burn (DoT).",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'burn', name: 'Burning', duration: 3, type: 'debuff' });
            return { damage: 10, message: `${caster.name} burns ${target.name}!` };
        }
    },
    {
        id: "ice_bolt",
        name: "Ice Bolt",
        cooldown: 2,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 5,
        range: 4,
        unlockLevel: 1,
        targetType: 'ranged',
        description: "Applies Chill. Stacking twice causes Freeze.",
        effectLogic: (caster, target) => {
            const isChilled = target.statusEffects.find((e: any) => e.id === 'chill');
            if (isChilled) {
                applyStatus(target, { id: 'freeze', name: 'Frozen', duration: 1, type: 'debuff' });
                return { damage: 5, message: `${target.name} is FROZEN!` };
            }
            applyStatus(target, { id: 'chill', name: 'Chilled', duration: 2, type: 'debuff' });
            return { damage: 5, message: `${target.name} is chilled.` };
        }
    },
    {
        id: "blink",
        name: "Blink",
        cooldown: 3,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 8,
        range: 3,
        unlockLevel: 3,
        targetType: 'area',
        description: "Teleports forward, leaving a mirror image.",
        effectLogic: (caster, targetCoords) => {
            caster.currentX = targetCoords.x;
            caster.currentY = targetCoords.y;
            return { message: `${caster.name} blinks through space!` };
        }
    },
    {
        id: "meteor",
        name: "Meteor",
        cooldown: 6,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 15,
        range: 6,
        unlockLevel: 6,
        targetType: 'area',
        description: "ULT: Massive AoE. Double damage to Frozen, detonates Burn.",
        effectLogic: (caster, target) => {
            return { damage: 25, message: `${caster.name} calls down a METEOR!` };
        }
    }
];

// --- Assassin Kit ---

export const assassinSkills: Skill[] = [
    {
        id: "poison_dart",
        name: "Poison Dart",
        cooldown: 2,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 4,
        unlockLevel: 1,
        targetType: 'ranged',
        description: "Ticks damage and reduces healing.",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'poison', name: 'Poisoned', duration: 4, type: 'debuff' });
            return { damage: 4, message: `${target.name} is poisoned.` };
        }
    },
    {
        id: "backstab",
        name: "Backstab",
        cooldown: 3,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 1,
        unlockLevel: 1,
        targetType: 'melee',
        description: "Guaranteed crit if striking from Stealth.",
        effectLogic: (caster, target) => {
            let dmg = 12;
            if (caster.isStealthed) dmg *= 2;
            caster.isStealthed = false;
            return { damage: dmg, message: `${caster.name} backstabs for ${dmg} damage!` };
        }
    },
    {
        id: "sneak",
        name: "Sneak",
        cooldown: 5,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 0,
        unlockLevel: 3,
        targetType: 'self',
        description: "Enters Stealth. Next strike shreds armor.",
        effectLogic: (caster) => {
            caster.isStealthed = true;
            return { message: `${caster.name} vanishes into shadows.` };
        }
    },
    {
        id: "fatal_wound",
        name: "Fatal Wound",
        cooldown: 7,
        currentCooldown: 0,
        costType: 'none',
        baseCost: 0,
        range: 1,
        unlockLevel: 6,
        targetType: 'melee',
        description: "ULT: Applies Bleed. Execute if below 20% HP.",
        effectLogic: (caster, target) => {
            return { damage: 15, message: `${caster.name} delivers a FATAL WOUND!` };
        }
    }
];

// --- Enchanter Kit ---

export const enchanterSkills: Skill[] = [
    {
        id: "radiant_beam",
        name: "Radiant Beam",
        cooldown: 2,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 5,
        range: 5,
        unlockLevel: 1,
        targetType: 'ranged',
        description: "Deals light damage and applies Blind.",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'blind', name: 'Blinded', duration: 2, type: 'debuff' });
            return { damage: 8, message: `${target.name} is blinded by light!` };
        }
    },
    {
        id: "kinetic_shield",
        name: "Kinetic Shield",
        cooldown: 4,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 10,
        range: 3,
        unlockLevel: 1,
        targetType: 'support',
        description: "Absorbs damage, explodes on break.",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'shield', name: 'Shielded', duration: 3, type: 'buff' });
            return { message: `Shielded ${target.name}!` };
        }
    },
    {
        id: "haste",
        name: "Haste",
        cooldown: 5,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 8,
        range: 4,
        unlockLevel: 3,
        targetType: 'support',
        description: "Increases speed and reduces cooldowns.",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'haste', name: 'Hasted', duration: 2, type: 'buff' });
            return { message: `${target.name} warped in time!` };
        }
    },
    {
        id: "divine_intervention",
        name: "Divine Intervention",
        cooldown: 8,
        currentCooldown: 0,
        costType: 'mp',
        baseCost: 20,
        range: 4,
        unlockLevel: 6,
        targetType: 'support',
        description: "ULT: Entirely immune to damage for 1 turn.",
        effectLogic: (caster, target) => {
            applyStatus(target, { id: 'immune', name: 'Invulnerable', duration: 1, type: 'buff' });
            return { message: `DIVINE INTERVENTION on ${target.name}!` };
        }
    }
];

// --- Passive Tree ---

export const PASSIVE_TREE: PassiveNode[] = [
    // Fighter
    {
        id: "iron_will",
        name: "Iron Will",
        classRestricted: "Fighter",
        description: "Armor/MR increases as HP drops.",
        cost: 1,
        prerequisites: [],
        effect: (unit) => {} 
    },
    {
        id: "unstoppable_force",
        name: "Unstoppable Force",
        classRestricted: "Fighter",
        description: "Damage to CC'd targets extends duration.",
        cost: 1,
        prerequisites: ["iron_will"],
        effect: (unit) => {}
    },
    // Mage
    {
        id: "mana_flow",
        name: "Mana Flow",
        classRestricted: "Mage",
        description: "Skills cost 50% less after Blink.",
        cost: 1,
        prerequisites: [],
        effect: (unit) => {}
    },
    {
        id: "elemental_mastery",
        name: "Elemental Mastery",
        classRestricted: "Mage",
        description: "Fire + Ice triggers Vaporize explosion.",
        cost: 1,
        prerequisites: ["mana_flow"],
        effect: (unit) => {}
    },
    // Assassin
    {
        id: "poison_weapons",
        name: "Poison Weapons",
        classRestricted: "Assassin",
        description: "Attacks refresh Poison/Bleed.",
        cost: 1,
        prerequisites: [],
        effect: (unit) => {}
    },
    {
        id: "shadow_blend",
        name: "Shadow Blend",
        classRestricted: "Assassin",
        description: "Kills reset Sneak cooldown.",
        cost: 1,
        prerequisites: ["poison_weapons"],
        effect: (unit) => {}
    },
    // Enchanter
    {
        id: "aura_of_clarity",
        name: "Aura of Clarity",
        classRestricted: "Enchanter",
        description: "Rapid mana regen for nearby allies.",
        cost: 1,
        prerequisites: [],
        effect: (unit) => {}
    },
    {
        id: "karmic_retribution",
        name: "Karmic Retribution",
        classRestricted: "Enchanter",
        description: "Attackers of buffed allies are Weakened.",
        cost: 1,
        prerequisites: ["aura_of_clarity"],
        effect: (unit) => {}
    }
];

export const basicMeleeAttack: Skill = {
    id: "basic_melee",
    name: "Melee Attack",
    cooldown: 0,
    currentCooldown: 0,
    costType: 'none',
    baseCost: 0,
    description: "Standard physical attack.",
    targetType: 'melee',
    range: 1,
    unlockLevel: 1,
    effectLogic: (caster, target) => {
        const damage = Math.max(1, Math.floor(caster.stats.strength * 1.2 - (target.stats.armor || 0)));
        return { damage, message: `${caster.name} attacks ${target.name} for ${damage} damage.` };
    }
};

export const moveAction: Skill = {
    id: "move",
    name: "Move",
    cooldown: 0,
    currentCooldown: 0,
    costType: 'none',
    baseCost: 0,
    description: "Move to a target tile.",
    targetType: 'area',
    range: -1,
    unlockLevel: 1,
    effectLogic: (caster, targetCoords) => {
        return { success: true, message: `${caster.name} moved to (${targetCoords.x}, ${targetCoords.y}).` };
    }
};
