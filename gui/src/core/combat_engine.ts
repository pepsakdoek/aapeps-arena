/**
 * @fileoverview Core engine responsible for managing turn-based combat logic.
 */

import type { Unit, Skill, MapGrid, Tile } from './game_models';

export function getDistance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

/**
 * Finds a path between two points using BFS (suitable for small grids).
 */
export function findPath(x0: number, y0: number, x1: number, y1: number, map: MapGrid): {x: number, y: number}[] | null {
    const queue: {x: number, y: number, path: {x: number, y: number}[]}[] = [{x: x0, y: y0, path: []}];
    const visited = new Set<string>();
    visited.add(`${x0},${y0}`);

    while (queue.length > 0) {
        const {x, y, path} = queue.shift()!;

        if (x === x1 && y === y1) return path;

        // 8-way movement
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                const ny = y + dy;
                const key = `${nx},${ny}`;

                if (nx >= 0 && nx < map.width && ny >= 0 && ny < map.height && !visited.has(key)) {
                    const tile = map.tiles.find(t => t.x === nx && t.y === ny);
                    // Pathfinding should respect obstacles and other units
                    if (tile && tile.type === 'walkable' && !tile.occupantId) {
                        visited.add(key);
                        queue.push({x: nx, y: ny, path: [...path, {x: nx, y: ny}]});
                    } else if (nx === x1 && ny === y1 && tile?.occupantId) {
                        // Can target an occupied tile but cannot end there (already handled by queue)
                        visited.add(key);
                    }
                }
            }
        }
    }
    return null;
}

export function attemptMove(unit: Unit, map: MapGrid, targetCoords: { x: number, y: number }): { success: boolean, message: string, path?: {x: number, y: number}[] } {
    if (unit.currentTU <= 0) {
        return { success: false, message: "Not enough Time Units (TU)!" };
    }

    const path = findPath(unit.currentX, unit.currentY, targetCoords.x, targetCoords.y, map);
    if (!path) {
        return { success: false, message: "No path to destination!" };
    }

    const totalDistance = path.length;
    // Sprint bonus: 2-TU move gives +1 range over two 1-TU moves
    const sprintRange = unit.moveRange * 2 + 1;
    
    let tuCost: number;
    if (totalDistance <= unit.moveRange) {
        tuCost = 1;
    } else if (totalDistance <= sprintRange) {
        tuCost = 2;
    } else {
        return { success: false, message: "Target is too far!" };
    }

    if (tuCost > unit.currentTU) {
        return { success: false, message: `Target is too far for remaining TU (${tuCost} TU required, have ${unit.currentTU})` };
    }

    // Execute Move
    const oldTile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
    if (oldTile) oldTile.occupantId = null;

    unit.currentX = targetCoords.x;
    unit.currentY = targetCoords.y;
    unit.currentTU -= tuCost;

    const newTile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
    if (newTile) newTile.occupantId = unit.id;

    return { success: true, message: `${unit.name} moved to (${targetCoords.x}, ${targetCoords.y}).`, path };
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
            return { success: false, message: `Target is out of range for ${skill.name} (Distance: ${distance}, Range: ${skill.range}).` };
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
        case 'move':
            return attemptMove(actingUnit, map, actionPayload.target);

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
