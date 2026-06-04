/**
 * @fileoverview Contains state machines and logic for controlling non-player characters (NPCs) in combat.
 * This module consumes the data models defined in game_models.js and uses map context from map_generator.js.
 */

// Assume Unit, MapGrid, Skill are imported from './game_models.js'
// Assume calculateDamage is available from './combat_engine.js'

/**
 * State machine for an enemy unit during combat.
 * @typedef {'PATROL' | 'DETECTING' | 'ENGAGING' | 'RETREATING'} EnemyState
 */

/**
 * Determines the next action for an enemy based on its current state and proximity to players.
 * @param {Unit} enemy - The enemy unit whose turn it is.
 * @param {MapGrid} map - The current battlefield map.
 * @param {Unit[]} playerUnits - List of active player units.
 * @returns {{action: string, targetId: string | null}} The determined action and target ID.
 */
function determineEnemyAction(enemy, map, playerUnits) {
    // 1. Check for immediate threat/opportunity (Simplified logic)
    const nearestPlayer = playerUnits.filter(u => u.currentHp > 0).sort((a, b) => calculateDistance(enemy, a) - calculateDistance(enemy, b))[0];

    if (!nearestPlayer) {
        return { action: 'WAIT', targetId: null }; // No targets left
    }

    // Placeholder for state machine logic:
    let currentState = 'DETECTING'; // Simplified assumption for MVP

    switch (currentState) {
        case 'PATROL':
            // If player is near, transition to DETECTING or ENGAGING
            if (calculateDistance(enemy, nearestPlayer) <= 5) {
                return { action: 'MOVE', targetId: `${nearestPlayer.id}` }; // Move towards threat
            }
            return { action: 'WAIT', targetId: null };

        case 'DETECTING':
            // If in range, transition to ENGAGING
            if (calculateDistance(enemy, nearestPlayer) <= 5) {
                return { action: 'ENGAGE', targetId: `${nearestPlayer.id}` };
            }
            return { action: 'MOVE', targetId: null };

        case 'ENGAGING':
            // If in range and not on cooldown, use a skill or basic attack.
            const availableSkill = enemy.learnedSkills.find(s => s.cooldown === 0);
            if (availableSkill) {
                return { action: 'SKILL', targetId: `${nearestPlayer.id}`, skillId: availableSkill.id };
            } else {
                // Fallback to basic attack if no skills are ready
                return { action: 'ATTACK', targetId: `${nearestPlayer.id}` };
            }

        case 'RETREATING':
            // Logic for retreat (not implemented yet)
            return { action: 'WAIT', targetId: null };
    }
}


/**
 * Calculates the distance between two units on the grid (Manhattan Distance approximation).
 * @param {Unit} u1 - First unit.
 * @param {Unit} u2 - Second unit.
 * @returns {number} The calculated distance.
 */
function calculateDistance(u1, u2) {
    // Assuming units have a current position property for this calculation to work accurately.
    const dx = Math.abs(u1.currentX - u2.currentX);
    const dy = Math.abs(u1.currentY - u2.currentY);
    return Math.max(dx, dy); // Chebyshev distance is often better for grid movement range checks
}