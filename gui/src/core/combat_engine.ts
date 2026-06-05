/**
 * @fileoverview Core engine responsible for managing turn-based combat logic.
 */

import type { Unit, Skill, MapGrid, Tile } from './game_models';

/**
 * Calculates Octile distance for 8-way movement with root(2) diagonal costs.
 */
export function getDistance(x1: number, y1: number, x2: number, y2: number): number {
    const dx = Math.abs(x1 - x2);
    const dy = Math.abs(y1 - y2);
    return Math.min(dx, dy) * 1.414 + (Math.max(dx, dy) - Math.min(dx, dy));
}

/**
 * Finds a path between two points using Dijkstra's algorithm.
 * Strictly blocks known obstacles, assumes hidden tiles are walkable.
 */
export function findPath(x0: number, y0: number, x1: number, y1: number, map: MapGrid, maxCost?: number): {x: number, y: number, cost: number}[] | null {
    interface Node {
        x: number;
        y: number;
        cost: number;
        path: {x: number, y: number, cost: number}[];
    }
    
    const pq: Node[] = [{x: x0, y: y0, cost: 0, path: []}];
    const visited = new Map<string, number>();

    while (pq.length > 0) {
        pq.sort((a, b) => a.cost - b.cost);
        const current = pq.shift()!;
        const key = `${current.x},${current.y}`;

        if (visited.has(key) && visited.get(key)! <= current.cost) continue;
        visited.set(key, current.cost);

        if (current.x === x1 && current.y === y1) {
            return current.path;
        }

        if (maxCost !== undefined && current.cost > maxCost) continue;

        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) continue;
                const nx = current.x + dx;
                const ny = current.y + dy;
                
                if (nx < 0 || nx >= map.width || ny < 0 || ny >= map.height) continue;

                const tile = map.tiles.find(t => t.x === nx && t.y === ny);
                if (!tile) continue;

                // Optimistic pathing: Hidden obstacles are assumed walkable
                if (tile.isVisible && tile.type === 'obstacle') continue;
                
                // Blocked by known occupants
                if (tile.isVisible && tile.occupantId && !(nx === x1 && ny === y1)) continue;

                const stepCost = (dx !== 0 && dy !== 0) ? 1.414 : 1.0;
                const nextCost = current.cost + stepCost;

                pq.push({
                    x: nx,
                    y: ny,
                    cost: nextCost,
                    path: [...current.path, {x: nx, y: ny, cost: nextCost}]
                });
            }
        }
    }

    return null;
}

/**
 * Validates a movement and calculates the path, but does NOT execute the move logic.
 * Execution is handled incrementally by the UI to allow for scouting revelations.
 */
export function validateMove(unit: Unit, map: MapGrid, targetCoords: { x: number, y: number }): { success: boolean, message: string, path?: {x: number, y: number, cost: number}[], tuCost?: number } {
    if (unit.currentTU <= 0) {
        return { success: false, message: "Not enough Time Units (TU)!" };
    }

    const path = findPath(unit.currentX, unit.currentY, targetCoords.x, targetCoords.y, map);
    if (!path) {
        return { success: false, message: "No path to destination!" };
    }

    // Check if target is a known obstacle
    const endTile = map.tiles.find(t => t.x === targetCoords.x && t.y === targetCoords.y);
    if (endTile?.isVisible && endTile.type === 'obstacle') {
        return { success: false, message: "Cannot move into a visible obstacle!" };
    }

    const totalCost = path.length > 0 ? path[path.length - 1].cost : 0;
    const singleMoveRange = unit.moveRange;
    const maxRange = (unit.currentTU === 1) ? singleMoveRange : (singleMoveRange * 2 + 1);

    if (totalCost > maxRange) {
        return { success: false, message: "Target is too far!" };
    }

    let tuCost = (totalCost <= singleMoveRange) ? 1 : 2;
    if (tuCost > unit.currentTU) {
         return { success: false, message: `Not enough TUs for that move (${tuCost} required).` };
    }

    return { success: true, message: "Valid path found.", path, tuCost };
}

/**
 * Uses Bresenham's algorithm to check if there is a clear line of sight between two points.
 */
export function hasLineOfSight(x0: number, y0: number, x1: number, y1: number, map: MapGrid): boolean {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let x = x0;
    let y = y0;
    let n = 1 + dx + dy;
    let x_inc = (x1 > x0) ? 1 : -1;
    let y_inc = (y1 > y0) ? 1 : -1;
    let error = dx - dy;
    dx *= 2;
    dy *= 2;

    for (; n > 0; --n) {
        if (x === x1 && y === y1) return true;

        if (x !== x0 || y !== y0) {
            const tile = map.tiles.find(t => t.x === x && t.y === y);
            if (tile && tile.type === 'obstacle') return false;
        }

        if (error > 0) {
            x += x_inc;
            error -= dy;
        } else {
            y += y_inc;
            error += dx;
        }
    }
    return true;
}

export function executeSkill(actingUnit: Unit, skill: Skill, target: any, map: MapGrid): { success: boolean, message: string } {
    if (actingUnit.currentTU <= 0) {
        return { success: false, message: "Not enough Time Units (TU)!" };
    }

    if (skill.currentCooldown > 0) {
        return { success: false, message: `${skill.name} is on cooldown for ${skill.currentCooldown} more turns.` };
    }

    if (skill.costType === 'mp') {
        if (actingUnit.currentMp < skill.baseCost) {
            return { success: false, message: `Not enough MP for ${skill.name} (Need ${skill.baseCost}, have ${actingUnit.currentMp}).` };
        }
    }

    const targetX = target.currentX !== undefined ? target.currentX : target.x;
    const targetY = target.currentY !== undefined ? target.currentY : target.y;

    if (skill.targetType === 'ranged' || skill.targetType === 'area') {
        if (!hasLineOfSight(actingUnit.currentX, actingUnit.currentY, targetX, targetY, map)) {
            return { success: false, message: `Target is blocked by an obstacle!` };
        }
    }

    if (skill.range !== -1 && skill.range !== 0) {
        const distance = getDistance(actingUnit.currentX, actingUnit.currentY, targetX, targetY);
        
        if (distance > skill.range) {
            return { success: false, message: `Target is out of range for ${skill.name} (Distance: ${distance.toFixed(1)}, Range: ${skill.range}).` };
        }
    }

    if (skill.costType === 'mp') {
        actingUnit.currentMp -= skill.baseCost;
    }

    actingUnit.currentTU -= 1;
    skill.currentCooldown = skill.cooldown;
    const result = skill.effectLogic(actingUnit, target, { map });

    if (result.damage && target.currentHp !== undefined) {
        target.currentHp = Math.max(0, target.currentHp - result.damage);
    }

    return { success: true, message: result.message };
}

export function handlePlayerAction(actingUnit: Unit, map: MapGrid, actionPayload: { type: string, target?: any, skillId?: string }): { success: boolean, message: string } {
    if (!actionPayload || !actionPayload.type) {
        return { success: false, message: "No action specified." };
    }

    switch (actionPayload.type) {
        // 'move' is now handled incrementally by the UI, but we keep the logic here for validation or AI
        case 'move':
            const validation = validateMove(actingUnit, map, actionPayload.target);
            if (!validation.success) return validation;
            
            // For now, if called via handlePlayerAction, we'll do the teleport to keep backward compatibility
            // but the UI will eventually call its own loop.
            const oldTile = map.tiles.find(t => t.x === actingUnit.currentX && t.y === actingUnit.currentY);
            if (oldTile) oldTile.occupantId = null;
            actingUnit.currentX = actionPayload.target.x;
            actingUnit.currentY = actionPayload.target.y;
            actingUnit.currentTU -= validation.tuCost!;
            const newTile = map.tiles.find(t => t.x === actingUnit.currentX && t.y === actingUnit.currentY);
            if (newTile) newTile.occupantId = actingUnit.id;
            return { success: true, message: `${actingUnit.name} moved.` };

        case 'skill':
            const skill = actingUnit.learnedSkills.find(s => s.id === actionPayload.skillId);
            if (!skill) {
                return { success: false, message: `Skill ${actionPayload.skillId} not found.` };
            }
            return executeSkill(actingUnit, skill, actionPayload.target, map);

        case 'wait':
            return { success: true, message: `${actingUnit.name} waits.` };

        default:
            return { success: false, message: "Unknown action type." };
    }
}
