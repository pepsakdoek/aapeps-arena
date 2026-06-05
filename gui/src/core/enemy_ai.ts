/**
 * @fileoverview Contains state machines and logic for controlling NPCs.
 */

import type { Unit, MapGrid } from './game_models';
import { getDistance, findPath } from './combat_engine';

/**
 * Determines the next action for an enemy unit.
 * @param {Unit} enemy - The enemy unit whose turn it is.
 * @param {MapGrid} map - The current battlefield map.
 * @param {Unit[]} playerUnits - List of active player units.
 * @returns {{type: string, target: any, skillId?: string}} The determined action payload.
 */
export function getEnemyTurnAction(enemy: Unit, map: MapGrid, playerUnits: Unit[]): { type: string, target: any, skillId?: string } {
    const alivePlayers = playerUnits.filter(u => u.currentHp > 0);
    if (alivePlayers.length === 0) {
        return { type: 'wait', target: null };
    }

    alivePlayers.sort((a, b) => getDistance(enemy.currentX, enemy.currentY, a.currentX, a.currentY) - 
                               getDistance(enemy.currentX, enemy.currentY, b.currentX, b.currentY));
    const nearestPlayer = alivePlayers[0];
    const dist = getDistance(enemy.currentX, enemy.currentY, nearestPlayer.currentX, nearestPlayer.currentY);

    const usableSkill = enemy.learnedSkills.find(s => 
        enemy.level >= s.unlockLevel &&
        s.currentCooldown === 0 && 
        (s.costType !== 'mp' || enemy.currentMp >= s.baseCost) &&
        (s.range === -1 || dist <= s.range)
    );

    if (usableSkill) {
        return { type: 'skill', skillId: usableSkill.id, target: nearestPlayer };
    }

    if (dist > 1) {
        // Use pathfinding to move towards player
        const path = findPath(enemy.currentX, enemy.currentY, nearestPlayer.currentX, nearestPlayer.currentY, map);
        if (path && path.length > 0) {
            // AI moves as far as its moveRange allows in 1 action
            const target = path[Math.min(path.length - 1, enemy.moveRange - 1)];
            return { type: 'move', target };
        }
    }

    return { type: 'wait', target: null };
}
