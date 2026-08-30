import React, { useState } from 'react';

export default function TaskAdd({ dispatch }) {
    const [inputValue, setInputValue] = useState('');

    const handleAddTask = () => {
        if (inputValue.trim() === '') return;
        dispatch({ type: 'ADD_TASK', payload: inputValue });
        setInputValue(''); // איפוס השדה לאחר ההוספה
    };

    return (
        <div className="task-add-container">
            <input
                type="text"
                className="task-input-field"
                placeholder="הכנס משימה חדשה..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
            />
            <button className="btn-add-task" onClick={handleAddTask}>
                הוסף משימה
            </button>
        </div>
    );
}