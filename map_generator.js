/**
 * @fileoverview Handles procedural generation of the tactical map grid and associated content like loot drops.
 */

// Assume Unit, MapGrid, Skill are imported from './game_models.js'
// Assume calculateDistance is available from './enemy_ai.js' // <-- Dependency for Loot Calculation

 const TILE_TYPE = {
    WALKABLE: 'walkable',
    OBSTACLE: 'obstacle',
    ENCOUNTER: 'encounter_trigger'
};

/**
 * Generates a traversable map grid of specified dimensions using a randomized walkable/obstacle model.
 * It ensures that a path exists between the start and end points via BFS verification.
 * @param {number} width - The desired width of the map.
 * @param {number} height - The desired height of the map.
 * @returns {MapGrid} A fully populated MapGrid object with guaranteed traversability.
 */
function generateBasicMap(width, height) {
    let tiles = [];
    let success = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!success && attempts < maxAttempts) {
        attempts++;
        tiles = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                // Randomized obstacle density (~30%)
                const isObstacle = Math.random() < 0.3 && !(x === 0 && y === 0) && !(x === width - 1 && y === height - 1));
                tiles.push({
                    x: x,
                    y: y,
                    type: isObstacle ? TILE_TYPE.OBSTACLE : TILE_TYPE.WALKABLE,
                    occupantId: null
                });
            }
        }

        // Verify traversability from start (0,0) to end (width-1, height-1)
        if (isTraversable(tiles, width, height)) {
            success = true;
        }
    }

    if (!success) {
        console.warn("[MAP GEN] Failed to generate traversable map after max attempts. Falling back to fully walkable grid.");
        // Fallback: everything is walkable
        tiles = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                tiles.push({ x: x, y: y, type: TILE_TYPE.WALKABLE, occupantId: null });
            }
        }
    }

    return { width: width, height: height, tiles: tiles };
}

/**
 * Helper for map generation: uses Breadth-First Search (BFS) to verify a path exists.
 * @param {Array} tiles - The current tile array.
 * @param {number} width - Map width.
 * @param {number} height - Map height.
 * @returns {boolean} True if a path exists from top-left to bottom-right.
 */
function isTraversable(tiles, width, height) {
    const start = { x: 0, y: 0 };
     const end = { x: width - 1, y: height - 1 };

    // Quick check if end point is blocked
    const endTile = tiles.find(t => t.x === end.x && t.y === end.y);
    if (endTile && endTile.type === TILE_TYPE.OBSTACLE) return false;

    const queue = [start];
     const visited = new Set();
     visited.add(`${start.x},${start.y}`);

    while (queue.length > 0) {
        const curr = queue.shift();
        if (curr.x === end.x && curr.y === end.y) return true;

        // Check 4 neighbors
        const neighbors = [
            { x: curr.x + 1, y: curr.y },
            { x: curr.x - 1, y: curr.y },
            { x: curr.x, y: curr.y + 1 },
            { x: curr.x, y: curr.y - 1 }
        ];

        for (const n of neighbors) {
            if (n.x >= 0 && n.x < width && n.y >= 0 && n.y < height) {
                const tile = tiles.find(t => t.x === n.x && t.y === n.y);
                if (tile && tile.type === TILE_TYPE.WALKABLE && !visited.has(`${n.x},${n.y}`)) {
                    visited.add(`${n.x},${n.y}`);
                    queue.push(n);
                }
            }
        }
    }

    return false;
}

/**
 * (Advanced) Placeholder for more complex algorithms like Cellular Automata.
 * @param {number} width - The desired width of the map.
 * @param {number} height - The desired height of the map.
 * @returns {MapGrid} A complex, traversable MapGrid object.
 */
function generateComplexMap(width, height) {
    console.warn("Using procedural walkable/obstacle grid generation.");
    return generateBasicMap(width, height);
}

/**
 * Finds the start and end points for the current level encounter.
 * @param {MapGrid} map - The generated map.
 * @returns {{start: {x: number, y: number}, end: {x: number, y: number}}} Start and End coordinates.
 */
function findStartEndPoints(map) {
    return {
        start: { x: 0, y: 0 },
        end: { x: map.width - 1, y: map.height - 1 }
    };
}

/**
 * Generates a pool of loot items based on encounter difficulty and combat outcome.
 * @param {{state: object, turnOrder: Unit[]}} initialSetup - The setup at the start of the round (used for difficulty context).
 * @param {object} finalState - The state at the end of the round (used to check if victory occurred).
 * @returns {{items: {name: string, type: 'item'|'consumable'|'equipment', value: number}[], success: boolean}} Loot data.
 */
function generateLoot(initialSetup, finalState) {
    const loot = { items: [], success: false };

    // Determine difficulty based on initial setup (e.g., average enemy level or total HP pool)
    const avgEnemyLevel = Math.max(...initialSetup.enemyUnits.map(u => u.level));

    if (!finalState || !finalState.playerUnits || finalState.playerUnits.length === 0) {
        console.log("[LOOT] Loot generation skipped: Player units are missing or empty.");
        return loot;
    }

    const isVictory = finalState.enemyUnits.every(u => u.currentHp <= 0);

    if (isVictory && avgEnemyLevel >= 1) {
        loot.success = true;
        // Simple loot generation based on difficulty: higher level means better chance/better items
        const baseChance = Math.min(0.8, 0.2 + (avgEnemyLevel * 0.1));

        if (Math.random() < baseChance) {
            console.log(`[LOOT] Loot generation triggered for Level ${avgEnemyLevel} encounter.`);
            // Mocking a few items based on success
            loot.items.push({ name: "Minor Health Potion", type: 'consumable', value: 10 });
            if (Math.random() > 0.5) {
                loot.items.push({ name: "Rusty Sword", type: 'equipment', value: 25 });
            }
        } else {
             console.log("[LOOT] Encounter was successful, but no loot dropped this time.");
        }
    } else {
        console.log("[LOOT] Loot generation skipped (Not a clear victory or difficulty too low).");
    }

    return loot;
}
