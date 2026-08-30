import React from 'react';
import TaskItem from './TaskItem';

export default function TaskList({ tasks, dispatch }) {
    if (tasks.length === 0) {
        return <p className="task-empty-message">אין משימות כרגע. הוסף משימה חדשה!</p>;
    }

    return (
        <div className="task-list-container">
            <ul className="task-list">
                {tasks.map(task => (
                    <TaskItem key={task.id} task={task} dispatch={dispatch} />
                ))}
            </ul>
        </div>
    );
}