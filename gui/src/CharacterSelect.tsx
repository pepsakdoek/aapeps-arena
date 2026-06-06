import React from 'react';
import type { UnitClass } from './core/game_models';
import { CLASS_TEMPLATES } from './core/game_models';
import './CharacterSelect.css';

interface CharacterSelectProps {
    onSelect: (classes: UnitClass[]) => void;
    onBack: () => void;
}

const CharacterSelect: React.FC<CharacterSelectProps> = ({ onSelect, onBack }) => {
    const [selected, setSelected] = React.useState<UnitClass[]>([]);

    const classes: UnitClass[] = ['Fighter', 'Mage', 'Assassin', 'Enchanter'];

    const toggleClass = (c: UnitClass) => {
        if (selected.includes(c)) {
            setSelected(selected.filter(item => item !== c));
        } else {
            if (selected.length < 4) {
                setSelected([...selected, c]);
            }
        }
    };

    return (
        <div className="char-select">
            <div className="menu-header">
                <h1>SELECT SQUAD</h1>
                <p className="subtitle">DEPLOYMENT PROTOCOL</p>
            </div>

            <div className="class-grid">
                {classes.map(c => (
                    <div 
                        key={c} 
                        className={`class-card ${selected.includes(c) ? 'active' : ''}`}
                        onClick={() => toggleClass(c)}
                    >
                        <h3>{c}</h3>
                        <p className="desc">{c === 'Fighter' ? 'Juggernaut' : c === 'Mage' ? 'Elementalist' : c === 'Assassin' ? 'Stalker' : 'Coordinator'}</p>
                        <ul className="stats-preview">
                            <li>HP: {CLASS_TEMPLATES[c].maxHp}</li>
                            <li>MOVE: {CLASS_TEMPLATES[c].moveRange}</li>
                        </ul>
                        {selected.includes(c) && <div className="check-mark">READY</div>}
                    </div>
                ))}
            </div>

            <div className="selection-footer">
                <p>Selected: {selected.length} / 4</p>
                <div className="footer-btns">
                    <button className="menu-btn secondary" onClick={onBack}>ABORT</button>
                    <button 
                        className="menu-btn primary" 
                        disabled={selected.length === 0}
                        onClick={() => onSelect(selected)}
                    >
                        INITIATE DEPLOYMENT
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CharacterSelect;
