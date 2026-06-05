/**
 * @fileoverview Core engine responsible for managing turn-based combat logic.
 */

import type { Unit, Skill, MapGrid, Tile } from './game_models';

export function getDistance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
}

export function attemptMove(unit: Unit, map: MapGrid, targetCoords: { x: number, y: number }): { success: boolean, message: string } {
    if (unit.currentTU <= 0) {
        return { success: false, message: "Not enough Time Units (TU)!" };
    }

    const distance = getDistance(unit.currentX, unit.currentY, targetCoords.x, targetCoords.y);
    const tuCost = Math.ceil(distance / unit.moveRange);

    if (tuCost > unit.currentTU) {
        return { success: false, message: `Target is too far! (${distance} tiles away, cost: ${tuCost} TU, have: ${unit.currentTU})` };
    }

    const targetTile = map.tiles.find(t => t.x === targetCoords.x && t.y === targetCoords.y);
    // ... rest of validation logic ...

    if (!targetTile) {
        return { success: false, message: `Cannot move to (${targetCoords.x}, ${targetCoords.y}): Tile does not exist.` };
    }
    if (targetTile.type !== 'walkable') {
        return { success: false, message: `Cannot move to (${targetCoords.x}, ${targetCoords.y}): Tile is a ${targetTile.type}.` };
    }
    if (targetTile.occupantId && targetTile.occupantId !== unit.id) {
        return { success: false, message: `Cannot move to (${targetCoords.x}, ${targetCoords.y}): Tile is occupied by ${targetTile.occupantId}.` };
    }

    // Update the map grid occupancy
    const oldTile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
    if (oldTile) {
        oldTile.occupantId = null;
    }

    unit.currentX = targetCoords.x;
    unit.currentY = targetCoords.y;
    
    const newTile = map.tiles.find(t => t.x === targetCoords.x && t.y === targetCoords.y);
    if (newTile) {
        newTile.occupantId = unit.id;
    }

    // Deduct TU
    unit.currentTU -= tuCost;

    return { success: true, message: `${unit.name} moves to (${targetCoords.x}, ${targetCoords.y}).` };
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

        // Don't check the start tile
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

    // --- NEW: Line of Sight Check for Ranged/Area Skills ---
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

    // Deduct TU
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
