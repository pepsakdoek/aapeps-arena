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

    if (distance > unit.moveRange) {
        return { success: false, message: `Target is too far! (${distance} tiles away, range: ${unit.moveRange})` };
    }

    const targetTile = map.tiles.find(t => t.x === targetCoords.x && t.y === targetCoords.y);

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
    unit.currentTU -= 1;

    return { success: true, message: `${unit.name} moves to (${targetCoords.x}, ${targetCoords.y}).` };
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

    if (skill.range !== -1 && skill.range !== 0) {
        const targetX = target.currentX !== undefined ? target.currentX : target.x;
        const targetY = target.currentY !== undefined ? target.currentY : target.y;
        const distance = getDistance(actingUnit.currentX, actingUnit.currentY, targetX, targetY);
        
        if (distance > skill.range) {
            return { success: false, message: `Target is out of range for ${skill.name} (Distance: ${distance}, Range: ${skill.range}).` };
        }
    }

    if (skill.costType === 'mp') {
        actingUnit.currentMp -= skill.baseCost;
    }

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
