/**
 * @fileoverview Core engine responsible for managing turn-based combat logic, movement, and action resolution.
 * This module consumes the data models defined in game_models.js.
 */

// Assume Unit, Skill, MapGrid types are imported from './game_models.js'
// Assume calculateDistance is available from './enemy_ai.js' // <-- Dependency for Loot Calculation

/**
 * Calculates the damage dealt by an attack.
 * @param {Unit} attacker - The attacking unit.
 * @param {Unit} target - The defending unit.
 * @returns {{damage: number, message: string}} Damage calculation result.
 */
function calculateDamage(attacker, target) {
    // Formula: Max(1, (Attacker.stats.strength * 1.2) - Target.stats.defense)
    // We are ensuring we use the 'strength' property from our Unit model.
    const baseDamage = attacker.stats.strength * 1.2;
     const finalDamage = Math.max(1, Math.floor(baseDamage - (target.stats.constitution || 5))); // Fallback to 5 if defense is missing
     return { damage: finalDamage, message: `${attacker.name} strikes ${target.name} for ${finalDamage} physical damage.` };
}

/**
 * Attempts to move a unit from its current tile to a target coordinate.
 * @param {Unit} unit - The unit attempting to move.
 * @param {MapGrid} map - The map context.
 * @param {{x: number, y: number}} targetCoords - The destination coordinates.
 * @returns {{success: boolean, message: string}} Result of the movement attempt.
 */
function attemptMove(unit, map, targetCoords) {
    // 1. Check if target is within move range (using Chebyshev Distance for grid-based movement).
    const dx = Math.abs(unit.currentX - targetCoords.x);
     const dy = Math.abs(unit.currentY - targetCoords.y);
     const distance = Math.max(dx, dy);

    if (distance > unit.moveRange) {
        return { success: false, message: `Target is too far! (${distance} tiles away, range: ${unit.moveRange})` };
    }

    // 2. Check if tile type at targetCoords is walkable and not occupied by another unit.
     const targetTile = map.tiles.find(t => t.x === targetCoords.x && t.y === targetCoords.y);

    if (!targetTile || targetTile.type !== 'walkable' || (targetTile.occupantId && targetTile.occupantId !== unit.id)) {
        return { success: false, message: "Cannot move there: Tile is blocked or occupied." };
    }

    // 3. Update the map grid occupancy
    const oldTile = map.tiles.find(t => t.x === unit.currentX && t.y === unit.currentY);
     if (oldTile) {
        oldTile.occupantId = null;
    }

    const newTile = targetTile;
     newTile.occupantId = unit.id;

    // Update the unit's position property for subsequent logic/rendering
    unit.currentX = targetCoords.x;
    unit.currentY = targetCoords.y;

    console.log(`[DEBUG] ${unit.name} successfully moved to (${targetCoords.x}, ${targetCoords.y}).`);
     return { success: true, message: `${unit.name} moves to (${targetCoords.x}, ${targetCoords.y}).` };
}

/**
 * Main function to process a player action (simulating mobile touch input).
 * @param {Unit} actingUnit - The unit taking the action.
 * @param {MapGrid} map - The current state of the battlefield.
 * @param {{type: 'move' | 'skill', target?: {x: number, y: number}, skillId?: string}} actionPayload - What the player tapped/selected.
 * @returns {{success: boolean, message: string}} Result of the action attempt.
 */
function handlePlayerAction(actingUnit, map, ActionPayload) {
    if (!ActionPayload || !ActionPayload.type) {
        return { success: false, message: "No action specified." };
    }

    switch (ActionPayload.type) {
        case 'move':
            // The target coordinates are expected in the payload for movement actions.
            const moveResult = attemptMove(actingUnit, map, ActionPayload.target);
            return moveResult;

        case 'skill':
            if (!ActionPayload.skillId) {
                return { success: false, message: "Skill ID is required for skill actions." };
            }
            // In a real implementation, we would check cooldowns and costs here before calling the effect logic.
            const skill = actingUnit.learnedSkills.find(s => s.id === ActionPayload.skillId);
            if (!skill) {
                return { success: false, message: `Skill ${ActionPayload.skillId} not found or available.` };
            }

            // Placeholder for calling the actual effect logic from game_models.js
            const result = skill.effectLogic(actingUnit, null, { map }); // Target is complex, passing placeholder for now
             return { success: true, message: `Skill used successfully! ${result.message}` };

        default:
            return { success: false, message: "Unknown action type." };
    }
}
