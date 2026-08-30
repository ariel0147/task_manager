import React, { useState } from 'react';

export default function TaskItem({ task, dispatch }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(task.text);

    const handleEditOrSave = () => {
        if (isEditing) {
            // אם אנחנו כרגע במצב עריכה - נשמור את השינוי
            dispatch({ type: 'EDIT_TASK', payload: { id: task.id, text: editText } });
        }
        // הופך את המצב: מעריכה לתצוגה, או מתצוגה לעריכה
        setIsEditing(!isEditing);
    };

    return (
        <li className="task-item">
            <div className="task-content">
                <input
                    type="checkbox"
                    className="task-checkbox"
                    checked={task.isCompleted}
                    onChange={() => dispatch({ type: 'TOGGLE_TASK', payload: task.id })}
                />

                {isEditing ? (
                    <input
                        type="text"
                        className="task-edit-input"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                    />
                ) : (
                    <span className={`task-text ${task.isCompleted ? 'task-text-completed' : ''}`}>
            {task.text}
          </span>
                )}
            </div>

            <div className="task-actions">
                <button
                    className={isEditing ? "btn-save" : "btn-edit"}
                    onClick={handleEditOrSave}
                >
                    {isEditing ? 'שמור' : 'עריכה'}
                </button>
                <button
                    className="btn-delete"
                    onClick={() => dispatch({ type: 'DELETE_TASK', payload: task.id })}
                >
                    מחיקה
                </button>
            </div>
        </li>
    );
}