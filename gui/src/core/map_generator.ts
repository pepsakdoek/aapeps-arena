/**
 * @fileoverview Handles procedural generation of the tactical map grid.
 */

import type { MapGrid, Tile, TileType } from './game_models';

export const TILE_TYPE: Record<string, TileType> = {
    WALKABLE: 'walkable',
    OBSTACLE: 'obstacle',
    ENCOUNTER: 'encounter_trigger'
};

export function generateBasicMap(width: number, height: number, safeTiles: {x: number, y: number}[] = []): MapGrid {
    let tiles: Tile[] = [];
    let success = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!success && attempts < maxAttempts) {
        attempts++;
        tiles = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const isSafe = safeTiles.some(st => st.x === x && st.y === y) || 
                               (x === 0 && y === 0) || 
                               (x === width - 1 && y === height - 1);

                const isObstacle = !isSafe && Math.random() < 0.3;
                
                tiles.push({
                    x: x,
                    y: y,
                    type: isObstacle ? TILE_TYPE.OBSTACLE : TILE_TYPE.WALKABLE,
                    occupantId: null,
                    isVisible: false,
                    isExplored: false
                });
            }
        }

        if (isTraversable(tiles, width, height)) {
            success = true;
        }
    }

    if (!success) {
        tiles = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                tiles.push({ x: x, y: y, type: TILE_TYPE.WALKABLE, occupantId: null });
            }
        }
    }

    return { width, height, tiles };
}

export function isTraversable(tiles: Tile[], width: number, height: number): boolean {
    const start = { x: 0, y: 0 };
    const end = { x: width - 1, y: height - 1 };

    const endTile = tiles.find(t => t.x === end.x && t.y === end.y);
    if (endTile && endTile.type === TILE_TYPE.OBSTACLE) return false;

    const queue = [start];
    const visited = new Set();
    visited.add(`${start.x},${start.y}`);

    while (queue.length > 0) {
        const curr = queue.shift()!;
        if (curr.x === end.x && curr.y === end.y) return true;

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

export function generateLoot(initialSetup: any, finalState: any): { items: any[], success: boolean } {
    const loot = { items: [], success: false };
    const avgEnemyLevel = initialSetup && initialSetup.enemyUnits ? Math.max(...initialSetup.enemyUnits.map((u: any) => u.level || 1)) : 1;

    if (!finalState || !finalState.playerUnits || finalState.playerUnits.length === 0) return loot;

    const isVictory = finalState.enemyUnits && finalState.enemyUnits.every((u: any) => u.currentHp <= 0);

    if (isVictory && avgEnemyLevel >= 1) {
        loot.success = true;
        const baseChance = Math.min(0.8, 0.2 + (avgEnemyLevel * 0.1));

        if (Math.random() < baseChance) {
            loot.items.push({ name: "Minor Health Potion", type: 'consumable', value: 10 } as any);
            if (Math.random() > 0.5) {
                loot.items.push({ name: "Rusty Sword", type: 'equipment', value: 25 } as any);
            }
        }
    }

    return loot;
}
