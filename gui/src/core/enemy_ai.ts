/**
 * @fileoverview Contains state machines and logic for controlling NPCs.
 */

import type { Unit, MapGrid } from './game_models';
import { getDistance } from './combat_engine';

export function getEnemyTurnAction(enemy: Unit, map: MapGrid, playerUnits: Unit[]): { type: string, target: any, skillId?: string } {
    const alivePlayers = playerUnits.filter(u => u.currentHp > 0);
    if (alivePlayers.length === 0) {
        return { type: 'wait', target: null };
    }

    alivePlayers.sort((a, b) => getDistance(enemy.currentX, enemy.currentY, a.currentX, a.currentY) - 
                               getDistance(enemy.currentX, enemy.currentY, b.currentX, b.currentY));
    const nearestPlayer = alivePlayers[0];
    const dist = getDistance(enemy.currentX, enemy.currentY, nearestPlayer.currentX, nearestPlayer.currentY);

    // 1. Try to use a skill if in range and unlocked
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
        const dx = Math.sign(nearestPlayer.currentX - enemy.currentX);
        const dy = Math.sign(nearestPlayer.currentY - enemy.currentY);
        
        const targets = [
            { x: enemy.currentX + dx, y: enemy.currentY + dy },
            { x: enemy.currentX + dx, y: enemy.currentY },
            { x: enemy.currentX, y: enemy.currentY + dy }
        ];

        for (const target of targets) {
            const tile = map.tiles.find(t => t.x === target.x && t.y === target.y);
            if (tile && tile.type === 'walkable' && (!tile.occupantId || tile.occupantId === enemy.id)) {
                return { type: 'move', target: target };
            }
        }
    }

    return { type: 'wait', target: null };
}
