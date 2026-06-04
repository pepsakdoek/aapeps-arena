import React from 'react';
import type { Unit } from './core/game_models';
import { PASSIVE_TREE } from './core/game_models';
import { spendAttributePoint, spendPassivePoint } from './core/progression_system';
import './ProgressionPanel.css';

interface ProgressionPanelProps {
    unit: Unit;
    onUpdate: (updatedUnit: Unit) => void;
    onClose: () => void;
}

const ProgressionPanel: React.FC<ProgressionPanelProps> = ({ unit, onUpdate, onClose }) => {
    
    const handleStatIncrease = (stat: keyof Unit['stats']) => {
        const updatedUnit = { ...unit, stats: { ...unit.stats }, points: { ...unit.points } };
        const result = spendAttributePoint(updatedUnit, stat);
        if (result.success) {
            onUpdate(updatedUnit);
        } else {
            alert(result.message);
        }
    };

    const handleUnlockPassive = (nodeId: string) => {
        const updatedUnit = { 
            ...unit, 
            stats: { ...unit.stats }, 
            points: { ...unit.points },
            activePassives: [...unit.activePassives] 
        };
        const result = spendPassivePoint(updatedUnit, nodeId);
        if (result.success) {
            onUpdate(updatedUnit);
        } else {
            alert(result.message);
        }
    };

    return (
        <div className="progression-panel">
            <div className="panel-header">
                <h2>{unit.name} - Level {unit.level}</h2>
                <button className="close-btn" onClick={onClose}>Back to Combat</button>
            </div>

            <div className="panel-content">
                <section className="stats-section">
                    <h3>Attributes</h3>
                    <p className="points-avail">Available Points: {unit.points.attribute}</p>
                    <div className="stat-grid">
                        {Object.entries(unit.stats).map(([stat, value]) => (
                            <div key={stat} className="stat-row">
                                <span className="stat-name">{stat}</span>
                                <span className="stat-value">{value}</span>
                                <button 
                                    className="plus-btn" 
                                    disabled={unit.points.attribute <= 0}
                                    onClick={() => handleStatIncrease(stat as keyof Unit['stats'])}
                                >+</button>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="passive-section">
                    <h3>Passive Tree</h3>
                    <p className="points-avail">Available Points: {unit.points.passive}</p>
                    <div className="passive-grid">
                        {PASSIVE_TREE.map(node => {
                            const isUnlocked = unit.activePassives.includes(node.id);
                            const canUnlock = !isUnlocked && 
                                              unit.points.passive >= node.cost && 
                                              node.prerequisites.every(p => unit.activePassives.includes(p));
                            
                            return (
                                <div key={node.id} className={`passive-node ${isUnlocked ? 'unlocked' : ''} ${canUnlock ? 'can-unlock' : ''}`}>
                                    <h4>{node.name}</h4>
                                    <p>{node.description}</p>
                                    {!isUnlocked && (
                                        <button 
                                            disabled={!canUnlock}
                                            onClick={() => handleUnlockPassive(node.id)}
                                        >
                                            Unlock ({node.cost} pts)
                                        </button>
                                    )}
                                    {isUnlocked && <span className="unlocked-tag">UNLOCKED</span>}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default ProgressionPanel;
