/**
 * @fileoverview Core data models for the XCom Fantasy Roguelike game.
 * These structures define the fundamental entities of the game world, including Units, Skills, and Items.
 * All components are designed with a JavaScript/TypeScript structure in mind to support web-friendly deployment (PWA).
 */

// --- Utility Types & Enums ---

/** @typedef {'Fighter' | 'Mage' | 'Rogue' | 'Enchanter'} UnitClass */
/** @typedef {'melee' | 'ranged' | 'support'} AttackRange */
/** @typedef {'walkable' | 'obstacle' | 'encounter_trigger'} TileType */

// --- Item Model ---

/**
 * Represents an item that can be equipped or used.
 * @typedef {object} Item
 * @property {string} id - Unique identifier for the item template.
 * @property {string} name - Display name of the item.
 * @property {'weapon' | 'armor' | 'ring' | 'footwear' | 'consumable'} type - What slot it occupies or what it does.
 * @property {number} baseValue - Base numerical value for loot calculation.
 * @property {object} stats - Stat modifiers provided by the item (e.g., { strength: 5, defense: 2 }).
 */

// --- Skill Model ---

/**
 * Defines a single action or ability available to a unit.
 * @typedef {object} Skill
 * @property {string} id - Unique identifier for the skill.
 * @property {string} name - Display name of the skill.
 * @property {number} cooldown - Turns until this skill can be used again.
 * @property {'none' | 'mp'} costType - What resource is consumed (or 'none').
 * @property {number} baseCost - The amount of resource consumed.
 * @property {string} description - Detailed explanation of the skill effect.
 * @property {(caster, target, context) => object} effectLogic - A function that takes caster, target, and game context to calculate results (e.g., damage dealt, healing done). This is the core logic hook.
 */

// --- Unit Model ---

/**
 * Represents a character or enemy unit in combat.
 * @typedef {object} Unit
 * @property {string} id - Unique ID for this specific instance of the unit (e.g., "player_fighter_01").
 * @property {UnitClass} charClass - The class defining its core abilities.
 * @property {number} maxHp - Maximum hit points.
 * @property {number} currentHp - Current hit points.
 * @property {number} level - Current character level.
 * @property {number} xp - Experience points accumulated.
 * @property {object} stats - Base attributes: { strength: number, intelligence: number, constitution: number }.
 * @property {number} moveRange - How many tiles the unit can move in one turn.
 * @property {number} initiative - Determines turn order priority.
 * @property {Array<Skill>} learnedSkills - List of skills available to this unit instance.
 * @property {object} equipment - Equipped items: { weapon: Item | null, armor: Item | null, rings: Array<Item | null>, footwear: Item | null }.
 */

// --- Map/Grid Model ---

/**
 * Represents a single tile on the tactical map grid.
 * @typedef {object} Tile
 * @property {number} x - X coordinate of the tile.
 * @property {number} y - Y coordinate of the tile.
 * @property {TileType} type - The physical nature of the tile (walkable, obstacle).
 * @property {?string} occupantId - ID of a unit currently occupying this tile, or null if empty.
 */

/**
 * Represents the entire tactical map grid.
 * @typedef {object} MapGrid
 * @property {number} width - Width of the map in tiles.
 * @property {number} height - Height of the map in tiles.
 * @property {Array<Tile>} tiles - A 2D array or list containing all Tile objects.
 */

// --- Example Placeholder Implementations (To be filled out) ---

/**
 * Placeholder for a basic Fighter skill.
 * @type {Skill}
 */
const fighterBasicAttack = {
    id: "fighter_basic_attack",
    name: "Basic Strike",
    cooldown: 1,
    costType: 'none',
    baseCost: 0,
    description: "A standard physical attack.",
    effectLogic: (caster, target) => {
        // Placeholder logic: Damage = caster.stats.strength * 1.5 - target.defense
        const damage = Math.max(1, Math.floor(caster.stats.strength * 1.5 - target.stats.defense));
        return { damage: damage, message: `${caster.name} strikes ${target.name} for ${damage} physical damage.` };
    }
};

/**
 * Placeholder for a basic Move action (handled by the game loop, but defined here for completeness).
 */
const moveAction = {
    id: "move",
    name: "Move",
    cooldown: 0, // Instantaneous action
    costType: 'none',
    baseCost: 0,
    description: "Moves the unit to an adjacent, unoccupied tile.",
    effectLogic: (caster, target) => {
        // Target here is expected to be a coordinate object {x: number, y: number}
        return { success: true, message: `${caster.name} moves to (${target.x}, ${target.y}).` };
    }
};