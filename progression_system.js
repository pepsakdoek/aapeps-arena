/**
 * @fileoverview Manages all character progression mechanics, including XP gain, level checks, and skill/stat point allocation.
 * This module consumes the data models defined in game_models.js.
 */

// Assume Unit, Skill, etc., are imported from './game_models.js'

/**
 * Calculates the required XP for the next level based on current level.
 * @param {number} currentLevel - The unit's current level.
 * @returns {number} The total cumulative XP needed to reach the next level.
 */
function calculateNextLevelXp(currentLevel) {
    // Example formula: BaseXP * (Level ^ 1.5)
    const base = 100;
    return Math.floor(base * Math.pow(currentLevel, 1.5));
}

/**
 * Processes XP gain after a combat encounter to check for level ups.
 * @param {Unit} unit - The unit that gained experience.
 * @param {number} xpGained - Total XP earned from the battle.
 * @returns {{leveledUp: boolean, message: string}} Status of leveling attempt.
 */
function processXPGain(unit, xpGained) {
    let totalXP = unit.xp + xpGained;
    const requiredForNextLevel = calculateNextLevelXp(unit.level);

    if (totalXP >= requiredForNextLevel) {
        // Calculate how many levels were gained in one go
        let newLevel = unit.level;
        let remainingXP = totalXP;

        while (remainingXP >= calculateNextLevelXp(newLevel)) {
            remainingXP -= calculateNextLevelXp(newLevel);
            newLevel++;
        }

        // Update Unit state
        unit.level = newLevel;
        unit.xp = remainingXP; // Carry over excess XP

        const levelUpMessage = `Congratulations! ${unit.name} leveled up to Level ${newLevel}!`;
        return { leveledUp: true, message: levelUpMessage };
    } else {
        // Update Unit state with new total XP
        unit.xp = totalXP;
        return { leveledUp: false, message: `${unit.name} gained ${xpGained} XP.` };
    }
}

/**
 * Handles the allocation of points after a level up.
 * @param {Unit} unit - The unit that just leveled up.
 * @returns {{message: string}} Confirmation message.
 */
function allocateLevelUpPoints(unit) {
    // Per Level Up Reward (as per plan): 1 Active Skill Point, 1 Passive Skill Point, 5 Attribute Points
    const activePoint = 1;
    const passivePoint = 1;
    const attributePoints = 5;

    console.log(`[PROGRESSION] Awarding points to ${unit.name}:`);
    console.log(`- Active Skill Points: +${activePoint}`);
    console.log(`- Passive Skill Points: +${passivePoint}`);
    console.log(`- Attribute Points: +${attributePoints}`);

    // In a full implementation, this would trigger UI updates and add points to the unit's internal point pool.
    return { message: `${unit.name} received 1 Active Point, 1 Passive Point, and ${attributePoints} Attribute Points.` };
}


/**
 * Placeholder for spending points on skills/passives.
 * @param {Unit} unit - The unit making the investment.
 * @param {'active' | 'passive'} type - Type of point being spent.
 * @returns {{success: boolean, message: string}} Result of the allocation attempt.
 */
function spendSkillPoint(unit, type) {
    // Logic to check if points are available and then modify unit.learnedSkills or a dedicated passive tree structure.
    console.log(`[PROGRESSION] Attempting to spend ${type} point on ${unit.name}. (Placeholder logic)`);
    return { success: true, message: `${type} point spent successfully.` };
}