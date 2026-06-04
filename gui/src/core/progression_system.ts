/**
 * @fileoverview Manages all character progression mechanics.
 */

import type { Unit } from './game_models';
import { PASSIVE_TREE } from './game_models';

export function calculateNextLevelXp(currentLevel: number): number {
    const base = 100;
    return Math.floor(base * Math.pow(currentLevel, 1.5));
}

export function processXPGain(unit: Unit, xpGained: number): { leveledUp: boolean, message: string } {
    let totalXP = unit.xp + xpGained;
    const requiredForNextLevel = calculateNextLevelXp(unit.level);

    if (totalXP >= requiredForNextLevel) {
        let newLevel = unit.level;
        let remainingXP = totalXP;

        while (remainingXP >= calculateNextLevelXp(newLevel)) {
            remainingXP -= calculateNextLevelXp(newLevel);
            newLevel++;
        }

        const oldLevel = unit.level;
        unit.level = newLevel;
        unit.xp = remainingXP;

        return { leveledUp: true, message: `Congratulations! ${unit.name} reached Level ${newLevel}!` };
    } else {
        unit.xp = totalXP;
        return { leveledUp: false, message: `${unit.name} gained ${xpGained} XP.` };
    }
}

export function allocateLevelUpPoints(unit: Unit, levelsGained: number = 1): { message: string } {
    // 5 Attribute points per level
    const attributePoints = 5 * levelsGained;
    
    // 1 Passive point every 2 levels (rare)
    // We calculate how many level thresholds (2, 4, 6...) were crossed
    let passivePoints = 0;
    for (let i = 1; i <= levelsGained; i++) {
        if ((unit.level - levelsGained + i) % 2 === 0) {
            passivePoints += 1;
        }
    }

    if (!unit.points) unit.points = { active: 0, passive: 0, attribute: 0 };
    
    unit.points.passive += passivePoints;
    unit.points.attribute += attributePoints;

    return { message: `${unit.name} gained ${attributePoints} Attribute Points and ${passivePoints} Passive Points.` };
}

export function spendAttributePoint(unit: Unit, stat: keyof Unit['stats']): { success: boolean, message: string } {
    if (unit.points.attribute > 0) {
        unit.stats[stat] += 1;
        unit.points.attribute -= 1;
        
        if (stat === 'constitution') {
            unit.maxHp += 2;
            unit.currentHp += 2;
        }

        return { success: true, message: `${stat} increased to ${unit.stats[stat]}.` };
    }
    return { success: false, message: "No attribute points available." };
}

export function spendPassivePoint(unit: Unit, nodeId: string): { success: boolean, message: string } {
    const node = PASSIVE_TREE.find(n => n.id === nodeId);
    if (!node) return { success: false, message: "Passive node not found." };

    if (unit.activePassives.includes(nodeId)) {
        return { success: false, message: "Passive already unlocked." };
    }

    if (unit.points.passive < node.cost) {
        return { success: false, message: "Not enough passive points." };
    }

    if (node.classRestricted && unit.charClass !== node.classRestricted) {
        return { success: false, message: `This passive is restricted to ${node.classRestricted}.` };
    }

    const hasPrereqs = node.prerequisites.every(p => unit.activePassives.includes(p));
    if (!hasPrereqs) {
        return { success: false, message: "Prerequisites not met." };
    }

    unit.points.passive -= node.cost;
    unit.activePassives.push(nodeId);
    node.effect(unit);

    return { success: true, message: `Unlocked ${node.name}!` };
}
